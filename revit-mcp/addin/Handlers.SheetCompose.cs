using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json.Nodes;
using Autodesk.Revit.DB;
using Autodesk.Revit.UI;

namespace RevitMcp
{
    /// <summary>
    /// Sheet composition: read everything drawn on a sheet with its outline in sheet millimetres,
    /// and move or stretch groups of sheet elements onto a layout grid. A drawn table (detail lines +
    /// text notes) stretched by (sx, sy) keeps every cell: text anchors move with the cells, text
    /// widths grow by sx and, with text_type_map, the text gets a larger type.
    /// </summary>
    internal static partial class Handlers
    {
        private static JsonArray Box2(double x0, double y0, double x1, double y1) =>
            new JsonArray(Mm(x0), Mm(y0), Mm(x1), Mm(y1));

        private static JsonNode SheetElements(UIApplication app, JsonObject p)
        {
            var doc = Doc(app);
            var sheet = RequireSheet(doc, ReqId(p, "sheet_id"));
            var items = new JsonArray();
            foreach (var e in new FilteredElementCollector(doc, sheet.Id).WhereElementIsNotElementType())
            {
                if (e.Id == sheet.Id) continue;
                var o = new JsonObject { ["id"] = e.Id.Value, ["category"] = e.Category?.Name };
                string kind;
                if (e is Viewport vp)
                {
                    var b = vp.GetBoxOutline(); var v = doc.GetElement(vp.ViewId) as View;
                    kind = "viewport";
                    o["box"] = Box2(b.MinimumPoint.X, b.MinimumPoint.Y, b.MaximumPoint.X, b.MaximumPoint.Y);
                    try { var l = vp.GetLabelOutline(); if (l != null && !l.IsEmpty) o["label"] = Box2(l.MinimumPoint.X, l.MinimumPoint.Y, l.MaximumPoint.X, l.MaximumPoint.Y); } catch { }
                    o["view_id"] = vp.ViewId.Value; o["view"] = v?.Name; o["view_type"] = v?.ViewType.ToString(); o["scale"] = v?.Scale;
                    var c = vp.GetBoxCenter(); o["centre"] = new JsonArray(Mm(c.X), Mm(c.Y));
                }
                else
                {
                    var bb = e.get_BoundingBox(sheet);
                    if (bb == null) continue;
                    o["box"] = Box2(bb.Min.X, bb.Min.Y, bb.Max.X, bb.Max.Y);
                    switch (e)
                    {
                        case ScheduleSheetInstance si:
                            kind = si.IsTitleblockRevisionSchedule ? "revision_schedule" : "schedule";
                            o["view_id"] = si.ScheduleId.Value; o["view"] = doc.GetElement(si.ScheduleId)?.Name; break;
                        case TextNote tn:
                            kind = "text"; o["text"] = tn.Text; o["type_id"] = tn.GetTypeId().Value;
                            o["type"] = doc.GetElement(tn.GetTypeId())?.Name; o["width_mm"] = Mm(tn.Width);
                            o["coord"] = new JsonArray(Mm(tn.Coord.X), Mm(tn.Coord.Y));
                            o["align"] = tn.HorizontalAlignment.ToString(); break;
                        case CurveElement ce:
                            kind = "line"; o["style"] = (ce.LineStyle as GraphicsStyle)?.Name;
                            var crv = ce.GeometryCurve;
                            if (crv is Line ln) { o["a"] = new JsonArray(Mm(ln.GetEndPoint(0).X), Mm(ln.GetEndPoint(0).Y)); o["b"] = new JsonArray(Mm(ln.GetEndPoint(1).X), Mm(ln.GetEndPoint(1).Y)); }
                            else o["curve"] = crv.GetType().Name;
                            break;
                        case FilledRegion fr: kind = "region"; o["type"] = doc.GetElement(fr.GetTypeId())?.Name; break;
                        case FamilyInstance fi:
                            kind = e.Category?.Id.Value == (long)BuiltInCategory.OST_TitleBlocks ? "titleblock" : "symbol";
                            o["family"] = fi.Symbol?.FamilyName; o["type"] = fi.Symbol?.Name; break;
                        case Dimension _: kind = "dimension"; break;
                        case RevisionCloud _: kind = "cloud"; break;
                        default: kind = "other"; o["class"] = e.GetType().Name; break;
                    }
                }
                o["kind"] = kind;
                items.Add(o);
            }
            var ol = sheet.Outline;
            return new JsonObject
            {
                ["sheet_id"] = sheet.Id.Value, ["number"] = sheet.SheetNumber, ["name"] = sheet.Name,
                ["sheet_mm"] = new JsonArray(Mm(ol.Max.U - ol.Min.U), Mm(ol.Max.V - ol.Min.V)),
                ["count"] = items.Count, ["elements"] = items,
            };
        }

        /// <summary>
        /// Size a schedule for its sheet cell: column widths (absolute or x factor), body / header /
        /// title text types, and a fixed body row height (so the bottom lands on a grid line).
        /// Returns the body row count and the visible column widths.
        /// </summary>
        private static JsonNode ScheduleLayout(UIApplication app, JsonObject p)
        {
            var doc = Doc(app);
            var s = RequireElement(doc, ReqId(p, "view_id")) as ViewSchedule ?? throw new ArgumentException("view_id is not a schedule.");
            return InTransaction(doc, "Schedule layout", () =>
            {
                var def = s.Definition;
                var added = new JsonArray();
                if (p["add_fields"] is JsonArray af)
                    foreach (var n in af)
                    {
                        var spec = n.AsObject(); var fname = spec["name"].GetValue<string>();
                        var existing = def.GetFieldOrder().Select(def.GetField).FirstOrDefault(f => f.GetName() == fname || f.ColumnHeading == (spec["heading"]?.GetValue<string>() ?? "\u0000"));
                        if (existing != null) { existing.IsHidden = false; added.Add($"{fname}: present"); continue; }
                        ScheduleField nf = null;
                        if (fname == "Count") nf = def.AddField(ScheduleFieldType.Count);
                        else
                        {
                            var sf = def.GetSchedulableFields().FirstOrDefault(f => f.GetName(doc).Equals(fname, StringComparison.OrdinalIgnoreCase));
                            if (sf == null) { added.Add($"{fname}: not schedulable"); continue; }
                            nf = def.AddField(sf);
                        }
                        if (spec["heading"] != null) nf.ColumnHeading = spec["heading"].GetValue<string>();
                        if (spec["index"] != null) { var order = def.GetFieldOrder().ToList(); order.Remove(nf.FieldId); order.Insert(Math.Min(spec["index"].GetValue<int>(), order.Count), nf.FieldId); def.SetFieldOrder(order); }
                        added.Add($"{fname}: added");
                    }
                if (p["hide_fields"] is JsonArray hf)
                    foreach (var n in hf)
                    {
                        var key = n.GetValue<string>();
                        var f = def.GetFieldOrder().Select(def.GetField).FirstOrDefault(x => x.GetName() == key || x.ColumnHeading == key);
                        if (f != null) { f.IsHidden = true; added.Add($"{key}: hidden"); }
                    }
                if (p["headings"] is JsonObject hd)
                    foreach (var kv in hd) { var f = def.GetFieldOrder().Select(def.GetField).FirstOrDefault(x => x.GetName() == kv.Key || x.ColumnHeading == kv.Key); if (f != null) f.ColumnHeading = kv.Value.GetValue<string>(); }
                var vis = def.GetFieldOrder().Select(def.GetField).Where(f => !f.IsHidden).ToList();
                var widths = (p["column_widths_mm"] as JsonArray)?.Select(n => n.GetValue<double>()).ToList();
                var factor = Num(p, "width_factor");
                for (var i = 0; i < vis.Count; i++)
                {
                    if (widths != null && i < widths.Count) vis[i].GridColumnWidth = FromMm(widths[i]);
                    else if (factor is double f) vis[i].GridColumnWidth *= f;
                }
                if (OptId(p, "body_text_type_id") is ElementId b) s.BodyTextTypeId = b;
                if (OptId(p, "header_text_type_id") is ElementId h) s.HeaderTextTypeId = h;
                if (OptId(p, "title_text_type_id") is ElementId t) s.TitleTextTypeId = t;
                if (p["show_title"] != null) def.ShowTitle = p["show_title"].GetValue<bool>();
                if (Num(p, "row_height_mm") is double rh) { s.RowHeightOverride = RowHeightOverrideOptions.All; s.RowHeight = FromMm(rh); }
                else if (p["row_height_mm"] != null) s.RowHeightOverride = RowHeightOverrideOptions.None;
                var body = s.GetTableData().GetSectionData(SectionType.Body);
                return new JsonObject
                {
                    ["rows"] = body.NumberOfRows, ["columns"] = vis.Count,
                    ["widths_mm"] = new JsonArray(vis.Select(f => (JsonNode)Mm(f.GridColumnWidth)).ToArray()),
                    ["show_title"] = def.ShowTitle,
                    ["fields"] = new JsonArray(vis.Select(f => (JsonNode)$"{f.GetName()} | {f.ColumnHeading}").ToArray()),
                    ["added"] = added,
                    ["schedulable"] = p["list_schedulable"]?.GetValue<bool>() == true ? new JsonArray(def.GetSchedulableFields().Select(f => (JsonNode)f.GetName(doc)).ToArray()) : null,
                };
            });
        }

        /// <summary>
        /// The revision schedule inside a title block family: list its parameters, hide its title,
        /// set parameters by name (e.g. a user-defined height so the empty rows fill the REVISIONS
        /// panel), set the body text type by name, then reload the family into the project.
        /// </summary>
        private static JsonNode TitleblockRevisionTable(UIApplication app, JsonObject p)
        {
            var doc = Doc(app);
            var tb = RequireElement(doc, ReqId(p, "element_id")) as FamilyInstance
                     ?? throw new ArgumentException("element_id is not a title block instance.");
            var fdoc = doc.EditFamily(tb.Symbol.Family);
            var report = new JsonArray();
            var apply = p["apply"]?.GetValue<bool>() ?? false;
            try
            {
                var schedules = new FilteredElementCollector(fdoc).OfClass(typeof(ViewSchedule)).Cast<ViewSchedule>()
                    .Where(s => s.IsTitleblockRevisionSchedule || s.Definition.CategoryId.Value == (long)BuiltInCategory.OST_Revisions).ToList();
                using (var t = new Transaction(fdoc, "MCP: revision table"))
                {
                    t.Start();
                    foreach (var s in schedules)
                    {
                        var o = new JsonObject { ["id"] = s.Id.Value, ["name"] = s.Name, ["show_title"] = s.Definition.ShowTitle };
                        var prms = new JsonArray();
                        foreach (Parameter q in s.Parameters)
                        {
                            var bip = (q.Definition as InternalDefinition)?.BuiltInParameter.ToString();
                            prms.Add($"{q.Definition.Name} [{bip}] = {(q.StorageType == StorageType.Double ? q.AsDouble().ToString("0.####") : q.AsValueString() ?? q.AsString() ?? q.AsInteger().ToString())} {(q.IsReadOnly ? "ro" : "")}");
                        }
                        o["parameters"] = prms;
                        if (apply)
                        {
                            if (p["show_title"] != null) s.Definition.ShowTitle = p["show_title"].GetValue<bool>();
                            if (Num(p, "row_height_mm") is double rh)
                            {
                                s.RowHeightOverride = RowHeightOverrideOptions.All;
                                s.RowHeight = FromMm(rh);
                            }
                            if (p["set"] is JsonObject set)
                                foreach (var kv in set)
                                {
                                    var q = s.Parameters.Cast<Parameter>().FirstOrDefault(x => x.Definition.Name == kv.Key);
                                    if (q == null || q.IsReadOnly) { report.Add($"{kv.Key}: not settable"); continue; }
                                    if (q.StorageType == StorageType.Double) q.Set(kv.Key.Contains("Height") ? FromMm(kv.Value.GetValue<double>()) : kv.Value.GetValue<double>());
                                    else if (q.StorageType == StorageType.Integer) q.Set(kv.Value.GetValue<int>());
                                    else if (q.StorageType == StorageType.String) q.Set(kv.Value.GetValue<string>());
                                }
                        }
                        report.Add(o);
                    }
                    if (apply) t.Commit(); else t.RollBack();
                }
                if (apply) fdoc.LoadFamily(doc, new OverwriteFamily());
            }
            finally { fdoc.Close(false); }
            return new JsonObject { ["schedules"] = report, ["applied"] = apply };
        }

        /// <summary>
        /// p' = origin + (sx (p - origin).x, sy (p - origin).y) + translate, applied to each element:
        /// viewports and schedules keep their size and move (by box centre / top-left), text notes get the
        /// new anchor, width x sx and optionally a new type, lines and filled regions are re-drawn through
        /// the mapped points, symbols move by their insertion point.
        /// </summary>
        private static JsonNode TransformSheetElements(UIApplication app, JsonObject p)
        {
            var doc = Doc(app);
            var sheet = RequireSheet(doc, ReqId(p, "sheet_id"));
            var ids = ReqIds(p, "element_ids");
            double ox = 0, oy = 0, sx = 1, sy = 1, dx = 0, dy = 0;
            if (p["origin_mm"] is JsonArray oa) { ox = FromMm(oa[0].GetValue<double>()); oy = FromMm(oa[1].GetValue<double>()); }
            if (p["scale"] is JsonArray sa) { sx = sa[0].GetValue<double>(); sy = sa[1].GetValue<double>(); }
            if (p["translate_mm"] is JsonArray ta) { dx = FromMm(ta[0].GetValue<double>()); dy = FromMm(ta[1].GetValue<double>()); }
            var typeMap = new Dictionary<long, ElementId>();
            if (p["text_type_map"] is JsonObject tm) foreach (var kv in tm) typeMap[long.Parse(kv.Key)] = new ElementId(kv.Value.GetValue<long>());
            var widthFactor = Num(p, "text_width_factor") ?? sx;
            XYZ F(XYZ q) => new XYZ(ox + sx * (q.X - ox) + dx, oy + sy * (q.Y - oy) + dy, q.Z);
            Curve MapCurve(Curve c)
            {
                if (c is Line l) { var a = F(l.GetEndPoint(0)); var b = F(l.GetEndPoint(1)); return a.DistanceTo(b) < 1e-6 ? null : Line.CreateBound(a, b); }
                if (c is Arc arc)
                {
                    if (!arc.IsBound) return Arc.Create(F(arc.Center), arc.Radius * Math.Min(Math.Abs(sx), Math.Abs(sy)), 0, 2 * Math.PI, XYZ.BasisX, XYZ.BasisY);
                    return Arc.Create(F(arc.GetEndPoint(0)), F(arc.GetEndPoint(1)), F(arc.Evaluate(0.5, true)));
                }
                var pts = c.Tessellate().Select(F).ToList();
                return pts.Count >= 2 ? Line.CreateBound(pts.First(), pts.Last()) : null;
            }
            return InTransaction(doc, "Transform sheet elements", () =>
            {
                var done = new JsonArray(); var replaced = new JsonObject(); var errors = new JsonArray();
                foreach (var id in ids)
                {
                    var e = doc.GetElement(id);
                    if (e == null) { errors.Add($"{id.Value}: missing"); continue; }
                    try
                    {
                        switch (e)
                        {
                            case Viewport vp: vp.SetBoxCenter(F(vp.GetBoxCenter())); break;
                            case ScheduleSheetInstance si:
                            {
                                var bb = si.get_BoundingBox(sheet); var tl = new XYZ(bb.Min.X, bb.Max.Y, 0);
                                ElementTransformUtils.MoveElement(doc, si.Id, F(tl) - tl); break;
                            }
                            case TextNote tn:
                            {
                                tn.Coord = F(tn.Coord);
                                if (typeMap.TryGetValue(tn.GetTypeId().Value, out var nt)) tn.ChangeTypeId(nt);
                                if (Num(p, "text_width_mm") is double tw)
                                {
                                    try { tn.Width = Math.Max(FromMm(tw), tn.GetMinimumAllowedWidth()); } catch { }
                                }
                                else if (Math.Abs(widthFactor - 1) > 1e-9)
                                {
                                    var w = tn.Width * widthFactor;
                                    try { tn.Width = Math.Max(w, tn.GetMinimumAllowedWidth()); } catch { }
                                }
                                break;
                            }
                            case CurveElement ce:
                            {
                                var nc = MapCurve(ce.GeometryCurve);
                                if (nc != null) ce.SetGeometryCurve(nc, true);
                                break;
                            }
                            case FilledRegion fr:
                            {
                                var loops = fr.GetBoundaries().Select(loop =>
                                {
                                    var cl = new CurveLoop();
                                    foreach (var c in loop) { var m = MapCurve(c); if (m != null) cl.Append(m); }
                                    return cl;
                                }).ToList();
                                var nr = FilledRegion.Create(doc, fr.GetTypeId(), sheet.Id, loops);
                                doc.Delete(fr.Id); replaced[id.Value.ToString()] = nr.Id.Value; break;
                            }
                            case FamilyInstance fi when fi.Location is LocationPoint lp:
                                ElementTransformUtils.MoveElement(doc, fi.Id, F(lp.Point) - lp.Point); break;
                            default:
                            {
                                var bb = e.get_BoundingBox(sheet);
                                if (bb == null) { errors.Add($"{id.Value}: no box"); continue; }
                                var c = (bb.Min + bb.Max) / 2; ElementTransformUtils.MoveElement(doc, e.Id, F(c) - c); break;
                            }
                        }
                        done.Add(id.Value);
                    }
                    catch (Exception ex) { errors.Add($"{id.Value}: {ex.Message}"); }
                }
                return new JsonObject { ["done"] = done.Count, ["replaced"] = replaced, ["errors"] = errors };
            });
        }
    }
}
