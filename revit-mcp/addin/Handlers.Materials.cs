using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json.Nodes;
using Autodesk.Revit.DB;
using Autodesk.Revit.DB.Visual;
using Autodesk.Revit.UI;

namespace RevitMcp
{
    /// <summary>
    /// Material pass (SIC-009 client instruction 19 Nov 2026): inventory every material with its graphics and usage,
    /// set a material's full graphics (colour, transparency, cut and surface patterns, render appearance),
    /// merge duplicates, give categories and compound layers a material, and rebuild direct shapes with a material.
    /// </summary>
    internal static partial class Handlers
    {
        // ---- geometry walk: the material a face really renders with ----------------------------------------------

        private static IEnumerable<(Solid solid, Category cat)> MaterialSolids(Document doc, GeometryElement g, Category owner)
        {
            if (g == null) yield break;
            foreach (var item in g)
            {
                if (item is Solid s && s.Faces.Size > 0 && s.Volume > 1e-12)
                {
                    var gs = doc.GetElement(s.GraphicsStyleId) as GraphicsStyle;
                    yield return (s, gs?.GraphicsStyleCategory ?? owner);
                }
                else if (item is GeometryInstance gi)
                    foreach (var x in MaterialSolids(doc, gi.GetInstanceGeometry(), owner)) yield return x;
            }
        }

        private static ElementId EffectiveFaceMaterial(Document doc, Face f, Category cat)
        {
            var id = f.MaterialElementId;
            if (id != null && id != ElementId.InvalidElementId && doc.GetElement(id) is Material) return id;
            for (var c = cat; c != null; c = c.Parent)
                if (c.Material != null) return c.Material.Id;
            return ElementId.InvalidElementId;
        }

        private static IEnumerable<Element> ModelElements(Document doc) =>
            new FilteredElementCollector(doc).WhereElementIsNotElementType()
                .Where(e => e.Category != null && e.Category.CategoryType == CategoryType.Model && e.OwnerViewId == ElementId.InvalidElementId
                            && !(e is RevitLinkInstance) && e.Category.Id.Value != (long)BuiltInCategory.OST_Cameras);

        private static string PatternText(Document doc, ElementId id)
        {
            if (id == null || id == ElementId.InvalidElementId) return null;
            if (!(doc.GetElement(id) is FillPatternElement fe)) return null;
            var fp = fe.GetFillPattern();
            if (fp.IsSolidFill) return "Solid fill";
            var grids = fp.GetFillGrids().Select(g => $"{g.Angle * 180 / Math.PI:0.#}deg@{g.Offset * MmPerFoot:0.##}mm");
            return $"{fe.Name} [{fp.Target}: {string.Join(", ", grids)}]";
        }

        private static JsonObject ColorJson(Color c) => c != null && c.IsValid ? new JsonObject { ["r"] = c.Red, ["g"] = c.Green, ["b"] = c.Blue } : null;

        private static readonly string[] FinishParamHints = { "Mark", "Type Mark", "Comments", "Type Comments", "Description", "Keynote", "Finish" };

        /// <summary>Every material with colour, transparency, patterns, render appearance and how many elements render with it;
        /// plus every model element with a face that renders with no material at all. elements:true adds per-element detail.</summary>
        private static JsonNode MaterialInventory(UIApplication app, JsonObject p)
        {
            var doc = Doc(app);
            var withElements = p["elements"]?.GetValue<bool>() ?? false;
            var usage = new Dictionary<long, HashSet<long>>();
            var usageCats = new Dictionary<long, Dictionary<string, int>>();
            var noMat = new JsonArray(); var perElement = new JsonArray();
            var opt = new Options { DetailLevel = ViewDetailLevel.Fine, ComputeReferences = false };
            foreach (var e in ModelElements(doc))
            {
                GeometryElement geo; try { geo = e.get_Geometry(opt); } catch { continue; }
                if (geo == null) continue;
                var mats = new Dictionary<long, double>(); double noneArea = 0; int faces = 0;
                foreach (var (s, cat) in MaterialSolids(doc, geo, e.Category))
                    foreach (Face f in s.Faces)
                    {
                        faces++;
                        var m = EffectiveFaceMaterial(doc, f, cat);
                        double a = f.Area * 0.09290304;
                        if (m == ElementId.InvalidElementId) noneArea += a;
                        else mats[m.Value] = (mats.TryGetValue(m.Value, out var v) ? v : 0) + a;
                    }
                if (faces == 0) continue;
                foreach (var m in mats.Keys)
                {
                    if (!usage.TryGetValue(m, out var set)) usage[m] = set = new HashSet<long>();
                    set.Add(e.Id.Value);
                    if (!usageCats.TryGetValue(m, out var cc)) usageCats[m] = cc = new Dictionary<string, int>();
                    cc[e.Category.Name] = (cc.TryGetValue(e.Category.Name, out var n) ? n : 0) + 1;
                }
                JsonObject Info()
                {
                    var o = new JsonObject { ["id"] = e.Id.Value, ["category"] = e.Category.Name, ["class"] = e.GetType().Name, ["name"] = e.Name };
                    if (e is FamilyInstance fi) { o["family"] = fi.Symbol.Family.Name; o["type"] = fi.Symbol.Name; }
                    var type = doc.GetElement(e.GetTypeId());
                    var fin = new JsonObject();
                    foreach (var src in new[] { e, type })
                    {
                        if (src == null) continue;
                        foreach (Parameter prm in src.Parameters)
                        {
                            var nm = prm.Definition?.Name; if (nm == null || prm.StorageType != StorageType.String) continue;
                            if (!FinishParamHints.Any(h => nm.IndexOf(h, StringComparison.OrdinalIgnoreCase) >= 0) && !nm.StartsWith("FAW_") ) continue;
                            var val = prm.AsString(); if (string.IsNullOrWhiteSpace(val)) continue;
                            fin[(src == type ? "T:" : "") + nm] = val.Length > 160 ? val.Substring(0, 160) : val;
                        }
                    }
                    o["text"] = fin;
                    return o;
                }
                if (noneArea > 1e-6)
                {
                    var o = Info(); o["no_material_m2"] = Math.Round(noneArea, 3); o["material_m2"] = Math.Round(mats.Values.Sum(), 3);
                    noMat.Add(o);
                }
                if (withElements)
                {
                    var o = Info();
                    var mo = new JsonObject();
                    foreach (var kv in mats) mo[doc.GetElement(new ElementId(kv.Key))?.Name ?? kv.Key.ToString()] = Math.Round(kv.Value, 3);
                    if (noneArea > 0) mo["<none>"] = Math.Round(noneArea, 3);
                    o["materials_m2"] = mo;
                    perElement.Add(o);
                }
            }
            // compound layers per type: the declared materials (a layer "By Category" is reported as <by category>)
            var layerUse = new Dictionary<long, List<string>>(); var byCatLayers = new JsonArray();
            foreach (var t in new FilteredElementCollector(doc).OfClass(typeof(HostObjAttributes)).Cast<HostObjAttributes>())
            {
                var cs = t.GetCompoundStructure(); if (cs == null) continue;
                var layers = cs.GetLayers();
                for (int i = 0; i < layers.Count; i++)
                {
                    var mid = layers[i].MaterialId;
                    if (mid == ElementId.InvalidElementId) { byCatLayers.Add($"{t.Category?.Name} '{t.Name}' layer {i} ({layers[i].Function}, {layers[i].Width * MmPerFoot:0.#} mm)"); continue; }
                    if (!layerUse.TryGetValue(mid.Value, out var l)) layerUse[mid.Value] = l = new List<string>();
                    l.Add($"{t.Name} L{i}");
                }
            }
            var materials = new JsonArray();
            foreach (var m in new FilteredElementCollector(doc).OfClass(typeof(Material)).Cast<Material>().OrderBy(x => x.Name))
            {
                var asset = doc.GetElement(m.AppearanceAssetId) as AppearanceAssetElement;
                var o = new JsonObject
                {
                    ["id"] = m.Id.Value, ["name"] = m.Name, ["class"] = m.MaterialClass,
                    ["color"] = ColorJson(m.Color), ["transparency"] = m.Transparency, ["shininess"] = m.Shininess, ["smoothness"] = m.Smoothness,
                    ["use_render_appearance"] = m.UseRenderAppearanceForShading,
                    ["cut_fg"] = PatternText(doc, m.CutForegroundPatternId), ["cut_fg_color"] = ColorJson(m.CutForegroundPatternColor),
                    ["cut_bg"] = PatternText(doc, m.CutBackgroundPatternId),
                    ["surface_fg"] = PatternText(doc, m.SurfaceForegroundPatternId), ["surface_fg_color"] = ColorJson(m.SurfaceForegroundPatternColor),
                    ["surface_bg"] = PatternText(doc, m.SurfaceBackgroundPatternId),
                    ["appearance"] = asset?.Name,
                    ["elements"] = usage.TryGetValue(m.Id.Value, out var set) ? set.Count : 0,
                };
                if (usageCats.TryGetValue(m.Id.Value, out var cc)) o["by_category"] = new JsonObject(cc.Select(kv => new KeyValuePair<string, JsonNode>(kv.Key, kv.Value)));
                if (layerUse.TryGetValue(m.Id.Value, out var lu)) o["type_layers"] = string.Join("; ", lu.Take(12));
                materials.Add(o);
            }
            var catMats = new JsonObject();
            foreach (Category c in doc.Settings.Categories)
                if (c.CategoryType == CategoryType.Model && c.Material != null) catMats[c.Name] = c.Material.Name;
            var r = new JsonObject
            {
                ["document"] = doc.Title, ["materials"] = materials, ["no_material_elements"] = noMat,
                ["by_category_layers"] = byCatLayers, ["category_materials"] = catMats,
            };
            if (withElements) r["elements"] = perElement;
            return r;
        }

        // ---- set a material's full graphics -------------------------------------------------------------------------

        private static FillPatternElement DraftingHatch(Document doc, double angle, double spacing, bool cross)
        {
            var name = $"Hatch {(cross ? "Cross " : "")}{angle:0.##} {spacing:0.##}";
            var pe = new FilteredElementCollector(doc).OfClass(typeof(FillPatternElement)).Cast<FillPatternElement>()
                .FirstOrDefault(f => f.Name == name && f.GetFillPattern().Target == FillPatternTarget.Drafting);
            if (pe != null) return pe;
            var r = angle * Math.PI / 180; var gap = FromMm(spacing);
            var fill = cross ? new FillPattern(name, FillPatternTarget.Drafting, FillPatternHostOrientation.ToView, r, gap, gap)
                             : new FillPattern(name, FillPatternTarget.Drafting, FillPatternHostOrientation.ToView, r, gap);
            return FillPatternElement.Create(doc, fill);
        }

        private static FillPatternElement ModelTile(Document doc, double x, double y)
        {
            var name = $"Tile {x:0.##} x {y:0.##}";
            var pe = new FilteredElementCollector(doc).OfClass(typeof(FillPatternElement)).Cast<FillPatternElement>()
                .FirstOrDefault(f => f.Name == name && f.GetFillPattern().Target == FillPatternTarget.Model);
            if (pe != null) return pe;
            var fp = new FillPattern(name, FillPatternTarget.Model, FillPatternHostOrientation.ToHost);
            fp.SetFillGrids(new List<FillGrid> { new FillGrid { Angle = 0, Offset = FromMm(y) }, new FillGrid { Angle = Math.PI / 2, Offset = FromMm(x) } });
            return FillPatternElement.Create(doc, fp);
        }

        private static readonly string[] DiffuseProps = { "generic_diffuse", "ceramic_color", "stone_color", "metal_color", "wallpaint_color",
            "plasticvinyl_color", "concrete_color", "masonrycmu_color", "hardwood_tint_color", "solidglass_transmittance_custom_color", "glazing_transmittance_color" };

        /// <summary>Gives the material its own render appearance (a copy, never shared) with the diffuse colour and transparency set.</summary>
        private static string SetAppearance(UIApplication app, Document doc, Material m, Color color, int transparency)
        {
            var asset = doc.GetElement(m.AppearanceAssetId) as AppearanceAssetElement;
            var own = "FAW " + m.Name;
            if (asset == null || asset.Name != own)
            {
                var existing = new FilteredElementCollector(doc).OfClass(typeof(AppearanceAssetElement)).Cast<AppearanceAssetElement>().FirstOrDefault(a => a.Name == own);
                if (existing != null) asset = existing;
                else
                {
                    var template = asset ?? new FilteredElementCollector(doc).OfClass(typeof(AppearanceAssetElement)).Cast<AppearanceAssetElement>()
                        .FirstOrDefault(a => a.GetRenderingAsset()?.FindByName("generic_diffuse") != null);
                    if (template != null && template.GetRenderingAsset()?.FindByName("generic_diffuse") == null)
                        template = new FilteredElementCollector(doc).OfClass(typeof(AppearanceAssetElement)).Cast<AppearanceAssetElement>()
                            .FirstOrDefault(a => a.GetRenderingAsset()?.FindByName("generic_diffuse") != null) ?? template;
                    if (template != null) asset = template.Duplicate(own);
                    else
                    {
                        var lib = app.Application.GetAssets(AssetType.Appearance).FirstOrDefault(a => a.Name == "Generic" || a.FindByName("generic_diffuse") != null);
                        if (lib == null) return "no appearance template available";
                        asset = AppearanceAssetElement.Create(doc, own, lib);
                    }
                }
                m.AppearanceAssetId = asset.Id;
            }
            using (var scope = new AppearanceAssetEditScope(doc))
            {
                var a = scope.Start(asset.Id);
                string set = null;
                foreach (var n in DiffuseProps)
                    if (a.FindByName(n) is AssetPropertyDoubleArray4d d && d.IsEditable()) { d.SetValueAsColor(color); set = n; break; }
                if (a.FindByName("generic_transparency") is AssetPropertyDouble t && t.IsEditable()) t.Value = transparency / 100.0;
                scope.Commit(true);
                return set == null ? $"{asset.Name}: no editable colour property (schema needs a manual asset)" : $"{asset.Name}: {set}";
            }
        }

        /// <summary>Creates or updates a material: exact colour, transparency, cut and surface patterns, render appearance.
        /// cut: {none} | {solid, color?} | {angle, spacing_mm, cross?, color?}; surface: {none} | {tile_x_mm, tile_y_mm, color?}.</summary>
        private static JsonNode SetMaterial(UIApplication app, JsonObject p)
        {
            var doc = Doc(app);
            var name = ReqStr(p, "name");
            return InTransaction(doc, $"Material {name}", () =>
            {
                var m = new FilteredElementCollector(doc).OfClass(typeof(Material)).Cast<Material>().FirstOrDefault(x => x.Name == name);
                var created = false;
                if (m == null) { m = (Material)doc.GetElement(Material.Create(doc, name)); created = true; }
                var o = new JsonObject { ["id"] = m.Id.Value, ["name"] = m.Name, ["created"] = created };
                if (p["color"] is JsonObject) m.Color = ColorOf(p, "color");
                if (Num(p, "transparency") is double tr) m.Transparency = (int)tr;
                if (Num(p, "shininess") is double sh) m.Shininess = (int)sh;
                if (Num(p, "smoothness") is double sm) m.Smoothness = (int)sm;
                if (Str(p, "material_class") is string mc) m.MaterialClass = mc;
                m.UseRenderAppearanceForShading = false;
                if (p["cut"] is JsonObject cut)
                {
                    if (cut["none"]?.GetValue<bool>() == true) m.CutForegroundPatternId = ElementId.InvalidElementId;
                    else
                    {
                        var solid = cut["solid"]?.GetValue<bool>() ?? false;
                        var pe = solid ? new FilteredElementCollector(doc).OfClass(typeof(FillPatternElement)).Cast<FillPatternElement>().First(f => f.GetFillPattern().IsSolidFill)
                                       : DraftingHatch(doc, Num(cut, "angle") ?? 45, Num(cut, "spacing_mm") ?? 1.5, cut["cross"]?.GetValue<bool>() ?? false);
                        m.CutForegroundPatternId = pe.Id;
                        m.CutForegroundPatternColor = cut["color"] is JsonObject ? ColorOf(cut, "color") : solid ? m.Color : new Color(128, 128, 128);
                    }
                    m.CutBackgroundPatternId = ElementId.InvalidElementId;
                    o["cut"] = PatternText(doc, m.CutForegroundPatternId);
                }
                if (p["surface"] is JsonObject sf)
                {
                    if (sf["none"]?.GetValue<bool>() == true) m.SurfaceForegroundPatternId = ElementId.InvalidElementId;
                    else
                    {
                        m.SurfaceForegroundPatternId = ModelTile(doc, Num(sf, "tile_x_mm") ?? 300, Num(sf, "tile_y_mm") ?? 300).Id;
                        m.SurfaceForegroundPatternColor = sf["color"] is JsonObject ? ColorOf(sf, "color") : new Color(160, 160, 160);
                    }
                    m.SurfaceBackgroundPatternId = ElementId.InvalidElementId;
                    o["surface"] = PatternText(doc, m.SurfaceForegroundPatternId);
                }
                if (p["appearance"]?.GetValue<bool>() == true)
                {
                    try { o["appearance"] = SetAppearance(app, doc, m, m.Color, m.Transparency); }
                    catch (Exception e) { o["appearance"] = "failed: " + e.Message; }
                }
                o["color"] = ColorJson(m.Color); o["transparency"] = m.Transparency;
                return o;
            });
        }

        // ---- merge duplicates -------------------------------------------------------------------------------------

        /// <summary>Points everything that uses material "from" at material "to": element and type material parameters,
        /// compound layers, painted faces, family geometry (families reloaded). Then deletes "from" when delete:true and
        /// no direct shape still uses it. When "to" does not exist "from" is simply renamed.</summary>
        private static JsonNode MergeMaterials(UIApplication app, JsonObject p)
        {
            var doc = Doc(app);
            var pairs = (p["pairs"] as JsonArray ?? throw new ArgumentException("pairs is required.")).Select(n => n.AsObject()).Select(o => (from: ReqStr(o, "from"), to: ReqStr(o, "to"))).ToList();
            var del = p["delete"]?.GetValue<bool>() ?? false;
            var scanPaint = p["scan_paint"]?.GetValue<bool>() ?? false;
            var report = new JsonArray();
            Material Find(Document d, string n) => new FilteredElementCollector(d).OfClass(typeof(Material)).Cast<Material>().FirstOrDefault(x => x.Name == n);
            // families first
            var editFamilies = p["families"]?.GetValue<bool>() ?? false;
            var famIds = !editFamilies ? new List<(ElementId, string)>()
                : new FilteredElementCollector(doc).OfClass(typeof(Family)).Cast<Family>().Where(f => f.IsEditable && !f.IsInPlace).Select(f => (f.Id, f.Name)).ToList();
            foreach (var (famId, famName) in famIds)
            {
                Document fdoc = null;
                try
                {
                    if (!(doc.GetElement(famId) is Family family) || !family.IsValidObject) continue;
                    fdoc = doc.EditFamily(family);
                    var hits = pairs.Where(pr => Find(fdoc, pr.from) != null).ToList();
                    if (hits.Count == 0) continue;
                    using (var t = new Transaction(fdoc, "MCP: Merge materials"))
                    {
                        t.Start();
                        foreach (var pr in hits)
                        {
                            var src = Find(fdoc, pr.from); var dst = Find(fdoc, pr.to);
                            if (dst == null) { src.Name = pr.to; continue; }
                            foreach (var el in new FilteredElementCollector(fdoc).WhereElementIsNotElementType())
                            {
                                var prm = el.get_Parameter(BuiltInParameter.MATERIAL_ID_PARAM);
                                if (prm != null && !prm.IsReadOnly && prm.AsElementId() == src.Id) prm.Set(dst.Id);
                            }
                            var fm = fdoc.FamilyManager;
                            var fps = fm.Parameters.Cast<FamilyParameter>().Where(x => x.StorageType == StorageType.ElementId).ToList();
                            var fts = fm.Types.Cast<FamilyType>().ToList();
                            foreach (var fp in fps)
                                foreach (var ft in fts)
                                    if (ft.HasValue(fp) && ft.AsElementId(fp) == src.Id) { fm.CurrentType = ft; fm.Set(fp, dst.Id); }
                        }
                        t.Commit();
                    }
                    fdoc.LoadFamily(doc, new OverwriteFamily());
                    report.Add($"family {famName}: {string.Join(", ", hits.Select(h => h.from))}");
                }
                catch (Exception e) { report.Add($"family {famName}: ERROR {e.Message}"); }
                finally { fdoc?.Close(false); }
            }
            var opt = new Options { ComputeReferences = true, DetailLevel = ViewDetailLevel.Fine };
            InTransaction(doc, "Merge materials", () =>
            {
                foreach (var pr in pairs)
                {
                    var src = Find(doc, pr.from); if (src == null) { report.Add($"{pr.from}: not in project"); continue; }
                    var dst = Find(doc, pr.to);
                    if (dst == null) { src.Name = pr.to; report.Add($"{pr.from} renamed to {pr.to}"); continue; }
                    int prms = 0, layers = 0, painted = 0; var ds = new List<long>();
                    var all = new FilteredElementCollector(doc).WhereElementIsNotElementType().ToElementIds()
                        .Concat(new FilteredElementCollector(doc).WhereElementIsElementType().ToElementIds()).ToList();
                    foreach (var eid in all)
                    {
                        var el = doc.GetElement(eid);
                        if (el == null || !el.IsValidObject || el is Material) continue;
                        try {
                        foreach (Parameter prm in el.Parameters)
                            if (prm.StorageType == StorageType.ElementId && !prm.IsReadOnly && prm.AsElementId() == src.Id) { try { prm.Set(dst.Id); prms++; } catch { } }
                        if (el is HostObjAttributes hoa && hoa.GetCompoundStructure() is CompoundStructure cs)
                        {
                            var changed = false;
                            for (int i = 0; i < cs.LayerCount; i++) if (cs.GetMaterialId(i) == src.Id) { cs.SetMaterialId(i, dst.Id); changed = true; layers++; }
                            if (changed) hoa.SetCompoundStructure(cs);
                        }
                        if (el is DirectShape d && d.GetMaterialIds(false).Contains(src.Id)) ds.Add(d.Id.Value);
                        if (scanPaint && !(el is ElementType) && el.Category != null && el.Category.CategoryType == CategoryType.Model)
                        {
                            GeometryElement g; try { g = el.get_Geometry(opt); } catch { continue; }
                            if (g == null) continue;
                            foreach (var s in SolidsOf(g))
                                foreach (Face f in s.Faces)
                                {
                                    try { if (doc.IsPainted(el.Id, f) && doc.GetPaintedMaterial(el.Id, f) == src.Id) { doc.Paint(el.Id, f, dst.Id); painted++; } } catch { }
                                }
                        }
                        } catch { }
                    }
                    foreach (Category c in doc.Settings.Categories)
                    {
                        if (c.Material?.Id == src.Id) c.Material = dst;
                        foreach (Category sc in c.SubCategories) if (sc.Material?.Id == src.Id) sc.Material = dst;
                    }
                    var line = $"{pr.from} -> {pr.to}: {prms} parameters, {layers} layers, {painted} painted faces";
                    if (ds.Count > 0) line += $"; {ds.Count} direct shapes still use it ({string.Join(",", ds.Take(20))}) - kept";
                    else if (del) { doc.Delete(src.Id); line += "; deleted"; }
                    else { line += "; old material left unused"; }
                    report.Add(line);
                }
                return null;
            });
            return new JsonObject { ["report"] = report };
        }

        // ---- category, layer and direct shape materials ------------------------------------------------------------

        private static Category CategoryByName(Document doc, string s)
        {
            if (Enum.TryParse<BuiltInCategory>(s, true, out var bic)) { var c = Category.GetCategory(doc, bic); if (c != null) return c; }
            foreach (Category c in doc.Settings.Categories) if (string.Equals(c.Name, s, StringComparison.OrdinalIgnoreCase)) return c;
            throw new ArgumentException($"No category '{s}'.");
        }

        /// <summary>Sets the Object Styles material of categories / subcategories: items [{category, subcategory?, material}].</summary>
        private static JsonNode SetCategoryMaterial(UIApplication app, JsonObject p)
        {
            var doc = Doc(app);
            var items = (p["items"] as JsonArray ?? throw new ArgumentException("items is required.")).Select(n => n.AsObject()).ToList();
            var done = new JsonArray();
            return InTransaction(doc, "Category materials", () =>
            {
                foreach (var it in items)
                {
                    var cat = CategoryByName(doc, ReqStr(it, "category"));
                    if (Str(it, "subcategory") is string sub)
                    {
                        Category sc = null; foreach (Category c in cat.SubCategories) if (c.Name == sub) sc = c;
                        if (sc == null) { done.Add($"{cat.Name}/{sub}: no such subcategory"); continue; }
                        cat = sc;
                    }
                    var m = new FilteredElementCollector(doc).OfClass(typeof(Material)).Cast<Material>().FirstOrDefault(x => x.Name == ReqStr(it, "material"))
                            ?? throw new ArgumentException($"No material '{Str(it, "material")}'.");
                    cat.Material = m; done.Add($"{cat.Name}: {m.Name}");
                }
                return new JsonObject { ["set"] = done };
            });
        }

        /// <summary>Sets compound layer materials of a wall/floor/ceiling/roof type: layers [{index, material}] or all:material.</summary>
        private static JsonNode SetLayerMaterials(UIApplication app, JsonObject p)
        {
            var doc = Doc(app);
            var type = RequireElement(doc, ReqId(p, "type_id")) as HostObjAttributes ?? throw new ArgumentException("type_id is not a wall, floor, ceiling or roof type.");
            Material M(string n) => new FilteredElementCollector(doc).OfClass(typeof(Material)).Cast<Material>().FirstOrDefault(x => x.Name == n) ?? throw new ArgumentException($"No material '{n}'.");
            return InTransaction(doc, "Layer materials", () =>
            {
                var cs = type.GetCompoundStructure() ?? throw new ArgumentException("The type has no compound structure.");
                var log = new JsonArray();
                if (Str(p, "all") is string all) { var m = M(all); for (int i = 0; i < cs.LayerCount; i++) cs.SetMaterialId(i, m.Id); log.Add($"all {cs.LayerCount} layers: {all}"); }
                if (p["layers"] is JsonArray arr)
                    foreach (var n in arr.Select(x => x.AsObject())) { var i = (int)ReqNum(n, "index"); var m = M(ReqStr(n, "material")); cs.SetMaterialId(i, m.Id); log.Add($"L{i}: {m.Name}"); }
                type.SetCompoundStructure(cs);
                return new JsonObject { ["type"] = type.Name, ["set"] = log };
            });
        }

        /// <summary>Paints faces of elements with a material (the cut keeps the body material and its hatch): every paintable
        /// face, or only faces whose normal is within 10 deg of "normal", optionally only faces with a point inside min/max (mm).
        /// overwrite:false leaves faces painted already.</summary>
        private static JsonNode PaintFaces(UIApplication app, JsonObject p)
        {
            var doc = Doc(app);
            var m = new FilteredElementCollector(doc).OfClass(typeof(Material)).Cast<Material>().FirstOrDefault(x => x.Name == ReqStr(p, "material"))
                    ?? throw new ArgumentException($"No material '{Str(p, "material")}'.");
            XYZ n = p["normal"] is JsonObject ? ToPoint(p["normal"]).Normalize() : null;
            var overwrite = p["overwrite"]?.GetValue<bool>() ?? true;
            var vertical = p["vertical_only"]?.GetValue<bool>() ?? false;
            XYZ bmin = p["box_min"] is JsonObject ? ToPoint(p["box_min"]) : null, bmax = p["box_max"] is JsonObject ? ToPoint(p["box_max"]) : null;
            if ((bmin == null) != (bmax == null)) throw new ArgumentException("box_min and box_max go together.");
            var log = new JsonArray();
            var opt = new Options { ComputeReferences = true, DetailLevel = ViewDetailLevel.Fine };
            return InTransaction(doc, "Paint faces", () =>
            {
                foreach (var id in ReqIds(p, "element_ids"))
                {
                    var el = RequireElement(doc, id); int painted = 0, skipped = 0, failed = 0;
                    foreach (var s in SolidsOf(el.get_Geometry(opt)))
                        foreach (Face f in s.Faces)
                        {
                            if (n != null)
                            {
                                if (!(f is PlanarFace pf) || pf.FaceNormal.DotProduct(n) < Math.Cos(10 * Math.PI / 180)) { skipped++; continue; }
                            }
                            if (vertical && (!(f is PlanarFace vf) || Math.Abs(vf.FaceNormal.Z) > 0.1)) { skipped++; continue; }
                            if (bmin != null)
                            {
                                var bb = f.GetBoundingBox(); var c = f.Evaluate((bb.Min + bb.Max) / 2);
                                var tol = FromMm(5);
                                if (c.X < bmin.X - tol || c.Y < bmin.Y - tol || c.Z < bmin.Z - tol || c.X > bmax.X + tol || c.Y > bmax.Y + tol || c.Z > bmax.Z + tol) { skipped++; continue; }
                            }
                            try
                            {
                                if (!overwrite && doc.IsPainted(el.Id, f)) { skipped++; continue; }
                                doc.Paint(el.Id, f, m.Id); painted++;
                            }
                            catch { failed++; }
                        }
                    log.Add($"{id.Value}: painted {painted}, skipped {skipped}, not paintable {failed}");
                }
                return new JsonObject { ["log"] = log };
            });
        }

        /// <summary>Paints every face of the solids inside an instance's family with a material (created in the family by
        /// name and colour when missing; the project's material of that name wins on load), then reloads it. The solids keep
        /// their own material, so a section still shows the body's cut hatch while the faces read as the finish.</summary>
        private static JsonNode PaintFamilyFaces(UIApplication app, JsonObject p)
        {
            var doc = Doc(app);
            var target = RequireElement(doc, ReqId(p, "element_id")) as FamilyInstance ?? throw new ArgumentException("element_id is not a family instance.");
            var name = ReqStr(p, "material");
            var proj = new FilteredElementCollector(doc).OfClass(typeof(Material)).Cast<Material>().FirstOrDefault(x => x.Name == name);
            var family = target.Symbol.Family; var familyName = family.Name;
            var fdoc = doc.EditFamily(family);
            int painted = 0, failed = 0;
            try
            {
                using (var t = new Transaction(fdoc, "MCP: Paint family faces"))
                {
                    t.Start();
                    var m = new FilteredElementCollector(fdoc).OfClass(typeof(Material)).Cast<Material>().FirstOrDefault(x => x.Name == name)
                            ?? (Material)fdoc.GetElement(Material.Create(fdoc, name));
                    if (proj != null) m.Color = proj.Color;
                    var opt = new Options { ComputeReferences = true, DetailLevel = ViewDetailLevel.Fine };
                    foreach (var form in new FilteredElementCollector(fdoc).WhereElementIsNotElementType().Where(e => e is GenericForm || e is FreeFormElement).ToList())
                        foreach (var s in SolidsOf(form.get_Geometry(opt)))
                            foreach (Face f in s.Faces)
                            {
                                try { fdoc.Paint(form.Id, f, m.Id); painted++; } catch { failed++; }
                            }
                    t.Commit();
                }
                fdoc.LoadFamily(doc, new OverwriteFamily());
            }
            finally { fdoc.Close(false); }
            return new JsonObject { ["family"] = familyName, ["painted"] = painted, ["failed"] = failed };
        }

        /// <summary>Creates or updates a phase filter: each status (new, existing, demolished, temporary) as ByCategory,
        /// Overridden or DontShow. Used so detail views show existing work with its own material cut hatch.</summary>
        private static JsonNode EnsurePhaseFilter(UIApplication app, JsonObject p)
        {
            var doc = Doc(app);
            var name = ReqStr(p, "name");
            PhaseStatusPresentation Pres(string k, PhaseStatusPresentation d) => Str(p, k) is string s
                ? (s.StartsWith("Over", StringComparison.OrdinalIgnoreCase) ? PhaseStatusPresentation.ShowOverriden
                   : s.StartsWith("Dont", StringComparison.OrdinalIgnoreCase) || s.StartsWith("Hide", StringComparison.OrdinalIgnoreCase) ? PhaseStatusPresentation.DontShow
                   : PhaseStatusPresentation.ShowByCategory) : d;
            return InTransaction(doc, $"Phase filter {name}", () =>
            {
                var f = new FilteredElementCollector(doc).OfClass(typeof(PhaseFilter)).Cast<PhaseFilter>().FirstOrDefault(x => x.Name == name)
                        ?? PhaseFilter.Create(doc, name);
                f.SetPhaseStatusPresentation(ElementOnPhaseStatus.New, Pres("new", PhaseStatusPresentation.ShowByCategory));
                f.SetPhaseStatusPresentation(ElementOnPhaseStatus.Existing, Pres("existing", PhaseStatusPresentation.ShowByCategory));
                f.SetPhaseStatusPresentation(ElementOnPhaseStatus.Demolished, Pres("demolished", PhaseStatusPresentation.DontShow));
                f.SetPhaseStatusPresentation(ElementOnPhaseStatus.Temporary, Pres("temporary", PhaseStatusPresentation.DontShow));
                return new JsonObject { ["id"] = f.Id.Value, ["name"] = f.Name };
            });
        }

        /// <summary>Rebuilds a wall / floor / ceiling / roof type's compound structure from layers listed top (exterior) to
        /// bottom (interior): [{width_mm, material, function: Finish1|Finish2|Substrate|Structure|Membrane|Insulation}].
        /// Floors keep their top: a thicker build-up grows downward.</summary>
        private static JsonNode SetCompoundLayers(UIApplication app, JsonObject p)
        {
            var doc = Doc(app);
            var type = RequireElement(doc, ReqId(p, "type_id")) as HostObjAttributes ?? throw new ArgumentException("type_id is not a host type.");
            var defs = (p["layers"] as JsonArray ?? throw new ArgumentException("layers is required.")).Select(n => n.AsObject()).ToList();
            return InTransaction(doc, "Compound layers", () =>
            {
                var layers = new List<CompoundStructureLayer>(); var log = new JsonArray();
                foreach (var d in defs)
                {
                    var m = new FilteredElementCollector(doc).OfClass(typeof(Material)).Cast<Material>().FirstOrDefault(x => x.Name == ReqStr(d, "material"))
                            ?? throw new ArgumentException($"No material '{Str(d, "material")}'.");
                    var fn = Enum.TryParse<MaterialFunctionAssignment>(Str(d, "function") ?? "Structure", true, out var f) ? f : MaterialFunctionAssignment.Structure;
                    layers.Add(new CompoundStructureLayer(FromMm(ReqNum(d, "width_mm")), fn, m.Id));
                    log.Add($"{fn} {ReqNum(d, "width_mm")} {m.Name}");
                }
                // edit the type's own structure so its end cap / openings settings stay valid for the category
                var cs = type.GetCompoundStructure() ?? CompoundStructure.CreateSimpleCompoundStructure(layers);
                cs.SetLayers(layers);
                var structural = layers.FindIndex(l => l.Function == MaterialFunctionAssignment.Structure);
                if (structural >= 0) { cs.SetNumberOfShellLayers(ShellLayerType.Exterior, structural); cs.SetNumberOfShellLayers(ShellLayerType.Interior, layers.Count - structural - 1); }
                if (structural >= 0) cs.StructuralMaterialIndex = structural;
                type.SetCompoundStructure(cs);
                return new JsonObject { ["type"] = type.Name, ["layers"] = log, ["width_mm"] = cs.GetWidth() * MmPerFoot };
            });
        }

        /// <summary>Splits a straight wall at a point on its location line into two walls (same type, height, parameters and
        /// phase). Inserts stay with the part they sit in. Returns both ids; the second part is a copy of the first.</summary>
        private static JsonNode SplitWall(UIApplication app, JsonObject p)
        {
            var doc = Doc(app);
            var wall = RequireElement(doc, ReqId(p, "wall_id")) as Wall ?? throw new ArgumentException("wall_id is not a wall.");
            var at = ToPoint(p["at"] ?? throw new ArgumentException("at is required."));
            var line = (wall.Location as LocationCurve)?.Curve as Line ?? throw new ArgumentException("The wall is not straight.");
            var a = line.GetEndPoint(0); var b = line.GetEndPoint(1);
            var t = line.Project(at).XYZPoint; t = new XYZ(t.X, t.Y, a.Z);
            if (t.DistanceTo(a) < FromMm(50) || t.DistanceTo(b) < FromMm(50)) throw new ArgumentException("The split point is at or beyond an end of the wall.");
            var dir = (b - a).Normalize(); double Along(XYZ q) => (q - a).DotProduct(dir); var cut = Along(t);
            List<(string n, StorageType st, object v)> Snap(Element e)
            {
                var r = new List<(string, StorageType, object)>();
                foreach (Parameter q in e.Parameters)
                {
                    if (q.IsReadOnly || !q.HasValue || q.Definition == null) continue;
                    object v = q.StorageType switch { StorageType.String => q.AsString(), StorageType.Integer => q.AsInteger(), StorageType.Double => q.AsDouble(), StorageType.ElementId => q.AsElementId(), _ => null };
                    if (v != null) r.Add((q.Definition.Name, q.StorageType, v));
                }
                return r;
            }
            void Apply(Element to, List<(string n, StorageType st, object v)> snap, params string[] skip)
            {
                foreach (var (n, st, v) in snap)
                {
                    if (skip.Contains(n)) continue;
                    var d = to.LookupParameter(n); if (d == null || d.IsReadOnly || d.StorageType != st) continue;
                    try { if (st == StorageType.String) d.Set((string)v); else if (st == StorageType.Integer) d.Set((int)v); else if (st == StorageType.Double) d.Set((double)v); else d.Set((ElementId)v); } catch { }
                }
            }
            return InTransaction(doc, "Split wall", () =>
            {
                var log = new JsonArray();
                var level = doc.GetElement(wall.LevelId) as Level;
                var wallSnap = Snap(wall); var typeId = wall.WallType.Id; var levelId = wall.LevelId; var flipped = wall.Flipped;
                var baseOff = wall.get_Parameter(BuiltInParameter.WALL_BASE_OFFSET).AsDouble();
                var height = wall.get_Parameter(BuiltInParameter.WALL_USER_HEIGHT_PARAM).AsDouble();
                // 1. inserts beyond the split point: remember them, then remove them
                var far = new List<(FamilySymbol sym, XYZ pt, bool ff, bool hf, List<(string, StorageType, object)> snap, long oldId)>();
                foreach (var iid in wall.FindInserts(true, false, false, false).ToList())
                {
                    if (!(doc.GetElement(iid) is FamilyInstance fi) || !(fi.Location is LocationPoint lp)) continue;
                    if (Along(lp.Point) < cut) { log.Add($"first part keeps {fi.Name} {iid.Value}"); continue; }
                    far.Add((fi.Symbol, lp.Point, fi.FacingFlipped, fi.HandFlipped, Snap(fi), iid.Value));
                }
                foreach (var f in far) doc.Delete(new ElementId(f.oldId));
                // 2. shorten the original (no join at the split end, or it re-extends), 3. new wall on the freed length
                WallUtils.DisallowWallJoinAtEnd(wall, 1);
                ((LocationCurve)wall.Location).Curve = Line.CreateBound(a, t);
                doc.Regenerate();
                var second = Wall.Create(doc, Line.CreateBound(t, b), typeId, levelId, height, baseOff, flipped, false);
                WallUtils.DisallowWallJoinAtEnd(second, 0);
                ((LocationCurve)second.Location).Curve = Line.CreateBound(t, b);
                Apply(second, wallSnap, "Base Offset", "Unconnected Height", "Mark");
                doc.Regenerate();
                var c1 = ((LocationCurve)wall.Location).Curve; var c2 = ((LocationCurve)second.Location).Curve;
                if (c1.GetEndPoint(1).DistanceTo(t) > FromMm(1) || c2.GetEndPoint(0).DistanceTo(t) > FromMm(1))
                    throw new InvalidOperationException($"Split ends moved after regeneration (first ends {ToMm(c1.GetEndPoint(1).Y):0}/{ToMm(c1.GetEndPoint(1).X):0}, second starts {ToMm(c2.GetEndPoint(0).Y):0}/{ToMm(c2.GetEndPoint(0).X):0}); rolled back.");
                // 4. inserts placed again in the second wall
                foreach (var f in far)
                {
                    var nfi = doc.Create.NewFamilyInstance(f.pt, f.sym, second, level, Autodesk.Revit.DB.Structure.StructuralType.NonStructural);
                    Apply(nfi, f.snap);
                    doc.Regenerate();
                    if (nfi.CanFlipFacing && nfi.FacingFlipped != f.ff) nfi.flipFacing();
                    if (nfi.CanFlipHand && nfi.HandFlipped != f.hf) nfi.flipHand();
                    log.Add($"second part: insert {f.oldId} placed again as {nfi.Id.Value} ({nfi.Name})");
                }
                return new JsonObject { ["first"] = wall.Id.Value, ["second"] = second.Id.Value, ["split_mm"] = PointJson(t), ["inserts"] = log };
            });
        }

        /// <summary>Lists wall / floor openings (Opening elements): id, host, rectangle (mm). Changes nothing.</summary>
        private static JsonNode ListOpenings(UIApplication app, JsonObject p)
        {
            var doc = Doc(app);
            var arr = new JsonArray();
            foreach (var o in new FilteredElementCollector(doc).OfClass(typeof(Opening)).Cast<Opening>())
            {
                var bb = o.get_BoundingBox(null);
                var item = new JsonObject { ["id"] = o.Id.Value, ["host"] = o.Host?.Id.Value, ["category"] = o.Category?.Name };
                if (o.IsRectBoundary && o.BoundaryRect != null && o.BoundaryRect.Count == 2) { item["a"] = PointJson(o.BoundaryRect[0]); item["b"] = PointJson(o.BoundaryRect[1]); }
                if (bb != null) { item["min"] = PointJson(bb.Min); item["max"] = PointJson(bb.Max); }
                arr.Add(item);
            }
            return new JsonObject { ["openings"] = arr };
        }

        /// <summary>Copies elements by an offset (hosted inserts find the host at their new place); returns the new ids.</summary>
        private static JsonNode CopyElements(UIApplication app, JsonObject p)
        {
            var doc = Doc(app);
            var ids = ReqIds(p, "element_ids");
            var d = new XYZ(FromMm(Num(p, "dx_mm") ?? 0), FromMm(Num(p, "dy_mm") ?? 0), FromMm(Num(p, "dz_mm") ?? 0));
            return InTransaction(doc, "Copy elements", () =>
            {
                var made = ElementTransformUtils.CopyElements(doc, ids, d);
                return new JsonObject { ["ids"] = new JsonArray(made.Select(i => (JsonNode)i.Value).ToArray()) };
            });
        }

        /// <summary>Lists each direct shape's solids (index, bounding box, volume, face materials) so materials can be given per solid.</summary>
        private static JsonNode DirectShapeSolids(UIApplication app, JsonObject p)
        {
            var doc = Doc(app);
            var outp = new JsonArray();
            foreach (var id in ReqIds(p, "element_ids"))
            {
                if (!(doc.GetElement(id) is DirectShape ds)) continue;
                var arr = new JsonArray(); int i = 0;
                foreach (var (s, cat) in MaterialSolids(doc, ds.get_Geometry(new Options { DetailLevel = ViewDetailLevel.Fine }), ds.Category))
                {
                    var bb = s.GetBoundingBox(); var a = bb.Transform.OfPoint(bb.Min); var b = bb.Transform.OfPoint(bb.Max);
                    var mats = s.Faces.Cast<Face>().Select(f => doc.GetElement(EffectiveFaceMaterial(doc, f, cat))?.Name ?? "<none>").Distinct();
                    arr.Add(new JsonObject { ["i"] = i++, ["min"] = PointJson(new XYZ(Math.Min(a.X, b.X), Math.Min(a.Y, b.Y), Math.Min(a.Z, b.Z))), ["max"] = PointJson(new XYZ(Math.Max(a.X, b.X), Math.Max(a.Y, b.Y), Math.Max(a.Z, b.Z))), ["vol_l"] = Math.Round(s.Volume * 28.3168466, 3), ["mats"] = string.Join("+", mats) });
                }
                outp.Add(new JsonObject { ["id"] = id.Value, ["name"] = ds.Name, ["solids"] = arr });
            }
            return new JsonObject { ["shapes"] = outp };
        }

        /// <summary>Rebuilds direct shapes face by face with a material: every face, or only faces that render with none
        /// (only_unassigned, default true). Planar solids stay solids (so sections still cut and hatch them).</summary>
        private static JsonNode SetDirectShapeMaterial(UIApplication app, JsonObject p)
        {
            var doc = Doc(app);
            var ids = ReqIds(p, "element_ids");
            var only = p["only_unassigned"]?.GetValue<bool>() ?? true;
            Material Mat(string n) => new FilteredElementCollector(doc).OfClass(typeof(Material)).Cast<Material>().FirstOrDefault(x => x.Name == n)
                    ?? throw new ArgumentException($"No material '{n}'.");
            // material: one name for every solid; solid_materials: one name per solid index (null/"" keeps that solid as it is)
            var m = Str(p, "material") is string mn ? Mat(mn) : null;
            var per = (p["solid_materials"] as JsonArray)?.Select(n => n == null ? null : n.GetValue<string>()).Select(n => string.IsNullOrEmpty(n) ? null : Mat(n)).ToList();
            if (m == null && per == null) throw new ArgumentException("material or solid_materials is required.");
            var log = new JsonArray();
            return InTransaction(doc, "Direct shape material", () =>
            {
                foreach (var id in ids)
                {
                    if (!(doc.GetElement(id) is DirectShape ds)) { log.Add($"{id.Value}: not a direct shape"); continue; }
                    var solids = MaterialSolids(doc, ds.get_Geometry(new Options { DetailLevel = ViewDetailLevel.Fine }), ds.Category).Select(x => x.solid).ToList();
                    if (per != null && per.Count != solids.Count) { log.Add($"{id.Value}: {solids.Count} solids, {per.Count} materials given - skipped"); continue; }
                    var builder = new TessellatedShapeBuilder { Target = TessellatedShapeBuilderTarget.Solid, Fallback = TessellatedShapeBuilderFallback.Abort, GraphicsStyleId = ElementId.InvalidElementId };
                    int faces = 0, si = -1;
                    foreach (var s in solids)
                    {
                        si++;
                        var sm = per != null ? per[si] : m;
                        builder.OpenConnectedFaceSet(true);
                        foreach (Face f in s.Faces)
                        {
                            var fm = f.MaterialElementId;
                            var has = fm != null && fm != ElementId.InvalidElementId && doc.GetElement(fm) is Material;
                            var use = sm == null ? (has ? fm : ElementId.InvalidElementId) : (only && has ? fm : sm.Id);
                            if (f is PlanarFace)
                            {
                                // keep the face whole (outer loop + holes) so hidden line views show no triangle edges
                                var loops = new List<IList<XYZ>>();
                                foreach (var cl in f.GetEdgesAsCurveLoops())
                                {
                                    var pts = new List<XYZ>();
                                    foreach (var c in cl) { var t = c.Tessellate(); for (int i = 0; i < t.Count - 1; i++) pts.Add(t[i]); }
                                    loops.Add(pts);
                                }
                                builder.AddFace(new TessellatedFace(loops, use));
                            }
                            else
                            {
                                var mesh = f.Triangulate();
                                for (int i = 0; i < mesh.NumTriangles; i++)
                                {
                                    var tr = mesh.get_Triangle(i);
                                    builder.AddFace(new TessellatedFace(new List<XYZ> { tr.get_Vertex(0), tr.get_Vertex(1), tr.get_Vertex(2) }, use));
                                }
                            }
                            faces++;
                        }
                        builder.CloseConnectedFaceSet();
                    }
                    try
                    {
                        builder.Build();
                        var res = builder.GetBuildResult();
                        ds.SetShape(res.GetGeometricalObjects());
                        log.Add($"{id.Value}: {faces} faces, outcome {res.Outcome}");
                    }
                    catch (Exception e) { log.Add($"{id.Value}: FAILED {e.Message}"); }
                }
                return new JsonObject { ["log"] = log };
            });
        }
    }
}
