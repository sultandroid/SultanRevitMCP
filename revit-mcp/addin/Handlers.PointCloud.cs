using System;
using System.IO;
using System.Linq;
using System.Text.Json.Nodes;
using Autodesk.Revit.DB;
using Autodesk.Revit.DB.PointClouds;
using Autodesk.Revit.UI;

namespace RevitMcp
{
    /// <summary>
    /// Point clouds as links: the scan stays an external .rcp/.rcs file, so a re-registered scan shows up
    /// after a reload instead of being copied into the model.
    /// </summary>
    internal static partial class Handlers
    {
        // Windows cloud-file attributes: a OneDrive/SharePoint "online-only" placeholder has one of these set,
        // and reading it would make Revit's main thread wait for the whole download.
        private const int FileAttributeOffline = 0x1000;
        private const int FileAttributeRecallOnDataAccess = 0x400000;

        /// <summary>
        /// link_point_cloud: links a ReCap scan (.rcp or .rcs) into the active model.
        /// Params: path, placement? "origin" (default: scan origin on internal origin) | "center" (scan centred on
        /// the internal origin in plan, elevation kept). Reuses the point cloud type when the same file is already
        /// linked. Refuses online-only cloud files. Returns the instance and type ids and the extents in mm.
        /// </summary>
        private static JsonNode LinkPointCloud(UIApplication app, JsonObject p)
        {
            var doc = Doc(app);
            if (doc.IsFamilyDocument) throw new ArgumentException("Point clouds can only be linked into a project.");

            var path = Path.GetFullPath(ReqStr(p, "path"));
            if (!File.Exists(path)) throw new ArgumentException($"No file at {path}.");
            var ext = Path.GetExtension(path).TrimStart('.').ToLowerInvariant();
            if (ext != "rcp" && ext != "rcs")
                throw new ArgumentException($"Only ReCap .rcp or .rcs scans can be linked, not .{ext}.");

            var attrs = (int)File.GetAttributes(path);
            if ((attrs & (FileAttributeOffline | FileAttributeRecallOnDataAccess)) != 0)
                throw new ArgumentException(
                    $"{path} is an online-only cloud file. Make it available on this device and wait for the download to finish, then link it; otherwise Revit would freeze while it downloads.");

            var engines = PointCloudEngineRegistry.GetSupportedEngines();
            if (!engines.Contains(ext, StringComparer.OrdinalIgnoreCase))
                throw new InvalidOperationException($"Revit has no point cloud engine for .{ext}. Engines: {string.Join(", ", engines)}.");

            var placement = (Str(p, "placement") ?? "origin").ToLowerInvariant();
            if (placement != "origin" && placement != "center")
                throw new ArgumentException($"placement must be 'origin' or 'center', not '{placement}'.");

            return InTransaction(doc, "Link point cloud", () =>
            {
                // Revit allows one type per scan file; a second Create for the same path fails.
                var type = new FilteredElementCollector(doc).OfClass(typeof(PointCloudType)).Cast<PointCloudType>()
                    .FirstOrDefault(t => SamePath(TypePath(t), path));
                var reused = type != null;
                type ??= PointCloudType.Create(doc, ext, path)
                         ?? throw new InvalidOperationException("Revit did not create a point cloud type for the file.");

                var instance = PointCloudInstance.Create(doc, type.Id, Transform.Identity)
                               ?? throw new InvalidOperationException("Revit did not place the point cloud.");
                doc.Regenerate();

                var bb = instance.get_BoundingBox(null);
                if (placement == "center" && bb != null)
                {
                    var c = (bb.Min + bb.Max) / 2;
                    ElementTransformUtils.MoveElement(doc, instance.Id, new XYZ(-c.X, -c.Y, 0));
                    doc.Regenerate();
                    bb = instance.get_BoundingBox(null);
                }

                return new JsonObject
                {
                    ["id"] = instance.Id.Value,
                    ["type_id"] = type.Id.Value,
                    ["type_reused"] = reused,
                    ["name"] = type.Name,
                    ["path"] = path,
                    ["placement"] = placement,
                    ["min"] = Mm3(bb?.Min),
                    ["max"] = Mm3(bb?.Max),
                    ["size_mm"] = bb == null ? null : Mm3(bb.Max - bb.Min),
                };
            });
        }

        /// <summary>
        /// sample_point_cloud: reads points from a linked point cloud so a model can be fitted to the scan.
        /// Params: id (point cloud instance), min?/max? (mm, model coordinates: a box to read from; default the
        /// whole cloud), count? (default 20000, at most 200000), spacing_mm? (average point spacing Revit aims for,
        /// default 50). Returns points as a flat [x,y,z,...] array in whole mm, model coordinates.
        /// </summary>
        private static JsonNode SamplePointCloud(UIApplication app, JsonObject p)
        {
            var doc = Doc(app);
            var id = ReqId(p, "id");
            var instance = doc.GetElement(id) as PointCloudInstance
                           ?? throw new ArgumentException($"Element {id} is not a point cloud instance.");
            var count = Math.Clamp((int)(Num(p, "count") ?? 20000), 1, 200000);
            var spacing = FromMm(Num(p, "spacing_mm") ?? 50);

            var bb = instance.get_BoundingBox(null) ?? throw new InvalidOperationException("The point cloud has no extents.");
            var min = p["min"] != null ? ToPoint(p["min"]) : bb.Min;
            var max = p["max"] != null ? ToPoint(p["max"]) : bb.Max;

            // Six inward-facing planes; Revit keeps points on the positive side of every plane.
            var planes = new System.Collections.Generic.List<Plane>
            {
                Plane.CreateByNormalAndOrigin(XYZ.BasisX, min), Plane.CreateByNormalAndOrigin(-XYZ.BasisX, max),
                Plane.CreateByNormalAndOrigin(XYZ.BasisY, min), Plane.CreateByNormalAndOrigin(-XYZ.BasisY, max),
                Plane.CreateByNormalAndOrigin(XYZ.BasisZ, min), Plane.CreateByNormalAndOrigin(-XYZ.BasisZ, max),
            };
            var filter = PointCloudFilterFactory.CreateMultiPlaneFilter(planes);
            var points = instance.GetPoints(filter, spacing, count);

            // Points come back in the cloud's own coordinates; the instance transform maps them into the model.
            var tf = instance.GetTransform();
            var flat = new JsonArray();
            foreach (var pt in points)
            {
                var m = tf.OfPoint(new XYZ(pt.X, pt.Y, pt.Z));
                flat.Add(Math.Round(m.X * MmPerFoot));
                flat.Add(Math.Round(m.Y * MmPerFoot));
                flat.Add(Math.Round(m.Z * MmPerFoot));
            }
            return new JsonObject { ["id"] = id.Value, ["count"] = points.Count, ["points"] = flat };
        }

        /// <summary>
        /// export_model_mesh: the triangulated solids of model elements, so a scan can be checked against the model.
        /// Params: element_ids? or categories? (display or built-in names; default every model element with solids),
        /// max_triangles? (default 200000, stops early and says so). Returns, per element, id, category, name and
        /// triangles as a flat [x1,y1,z1,x2,...] array in whole mm, model coordinates. Changes nothing.
        /// </summary>
        private static JsonNode ExportModelMesh(UIApplication app, JsonObject p)
        {
            var doc = Doc(app);
            var limit = (int)(Num(p, "max_triangles") ?? 200000);
            System.Collections.Generic.IEnumerable<Element> elements;
            if (p["element_ids"] is JsonArray idArray && idArray.Count > 0)
                elements = idArray.Select(n => RequireElement(doc, new ElementId(n.GetValue<long>())));
            else
            {
                var cats = (p["categories"] as JsonArray)?.Select(n => n.GetValue<string>()).ToList();
                elements = new FilteredElementCollector(doc).WhereElementIsNotElementType()
                    .Where(e => e.Category != null && e.Category.CategoryType == CategoryType.Model && !(e is PointCloudInstance) && !(e is RevitLinkInstance) && !(e is ImportInstance))
                    .Where(e => cats == null || cats.Any(c => string.Equals(c, e.Category.Name, StringComparison.OrdinalIgnoreCase)
                                                              || string.Equals(c, ((BuiltInCategory)e.Category.Id.Value).ToString(), StringComparison.OrdinalIgnoreCase)));
            }
            var options = new Options { DetailLevel = ViewDetailLevel.Fine };
            var result = new JsonArray();
            int total = 0; bool truncated = false;
            foreach (var e in elements)
            {
                var geometry = e.get_Geometry(options);
                if (geometry == null) continue;
                var flat = new JsonArray();
                foreach (var solid in SolidsOf(geometry))
                    foreach (Face face in solid.Faces)
                    {
                        var mesh = face.Triangulate();
                        if (mesh == null) continue;
                        for (var t = 0; t < mesh.NumTriangles; t++)
                        {
                            if (total >= limit) { truncated = true; break; }
                            var tri = mesh.get_Triangle(t);
                            for (var k = 0; k < 3; k++)
                            {
                                var v = tri.get_Vertex(k);
                                flat.Add(Math.Round(v.X * MmPerFoot)); flat.Add(Math.Round(v.Y * MmPerFoot)); flat.Add(Math.Round(v.Z * MmPerFoot));
                            }
                            total++;
                        }
                    }
                if (flat.Count == 0) continue;
                result.Add(new JsonObject { ["id"] = e.Id.Value, ["category"] = e.Category?.Name, ["name"] = e.Name, ["triangles"] = flat });
                if (truncated) break;
            }
            return new JsonObject { ["elements"] = result, ["triangles"] = total, ["truncated"] = truncated };
        }

        private static string TypePath(PointCloudType t)
        {
            try { var mp = t.GetPath(); return mp == null ? null : ModelPathUtils.ConvertModelPathToUserVisiblePath(mp); }
            catch (Autodesk.Revit.Exceptions.ApplicationException) { return null; }
        }

        private static bool SamePath(string a, string b)
        {
            if (string.IsNullOrEmpty(a)) return false;
            try { return string.Equals(Path.GetFullPath(a), b, StringComparison.OrdinalIgnoreCase); }
            catch (ArgumentException) { return false; }
        }

        private static JsonObject Mm3(XYZ v) =>
            v == null ? null : new JsonObject { ["x"] = ToMm(v.X), ["y"] = ToMm(v.Y), ["z"] = ToMm(v.Z) };
    }
}
