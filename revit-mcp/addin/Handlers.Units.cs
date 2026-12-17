using System;
using System.Linq;
using System.Text.Json.Nodes;
using Autodesk.Revit.DB;
using Autodesk.Revit.UI;

namespace RevitMcp
{
    internal static partial class Handlers
    {
        /// <summary>
        /// set_project_units: project Length format (ISO 129-1 default: millimetres, accuracy 1, no unit symbol).
        /// dimension_types: "all" (default) makes every linear/angular-free dimension type use the project setting,
        /// "none" leaves them. Params: unit ("mm"|"m"|"cm"), accuracy (default 1), symbol (bool, default false).
        /// </summary>
        private static JsonNode SetProjectUnits(UIApplication app, JsonObject p)
        {
            var doc = Doc(app);
            var unit = (Str(p, "unit") ?? "mm").ToLowerInvariant();
            var uid = unit == "m" ? UnitTypeId.Meters : unit == "cm" ? UnitTypeId.Centimeters : UnitTypeId.Millimeters;
            var acc = p["accuracy"] != null ? (double)p["accuracy"] : (unit == "mm" ? 1.0 : unit == "cm" ? 0.1 : 0.001);
            var symbol = p["symbol"] != null && (bool)p["symbol"];
            var dims = (Str(p, "dimension_types") ?? "all").ToLowerInvariant();
            return InTransaction(doc, "Set project units", () =>
            {
                var units = doc.GetUnits();
                var fo = new FormatOptions(uid) { Accuracy = acc };
                if (symbol) { var sy = fo.GetValidSymbols().FirstOrDefault(s => !s.Empty()); if (sy != null) fo.SetSymbolTypeId(sy); }
                else fo.SetSymbolTypeId(new ForgeTypeId());
                units.SetFormatOptions(SpecTypeId.Length, fo);
                doc.SetUnits(units);
                var fixedTypes = new JsonArray(); var failed = new JsonArray();
                if (dims == "all")
                    foreach (var dt in new FilteredElementCollector(doc).OfClass(typeof(DimensionType)).Cast<DimensionType>())
                    {
                        if (dt.StyleType != DimensionStyleType.Linear && dt.StyleType != DimensionStyleType.Diameter && dt.StyleType != DimensionStyleType.Radial
                            && dt.StyleType != DimensionStyleType.ArcLength && dt.StyleType != DimensionStyleType.LinearFixed) continue;
                        try
                        {
                            var cur = dt.GetUnitsFormatOptions();
                            if (cur != null && cur.UseDefault) continue;
                            dt.SetUnitsFormatOptions(new FormatOptions { UseDefault = true });
                            fixedTypes.Add(dt.Name);
                        }
                        catch (Exception e) { failed.Add(dt.Name + ": " + e.Message); }
                    }
                var back = doc.GetUnits().GetFormatOptions(SpecTypeId.Length);
                return new JsonObject
                {
                    ["length_unit"] = back.GetUnitTypeId().TypeId, ["accuracy"] = back.Accuracy,
                    ["symbol"] = back.GetSymbolTypeId().Empty() ? "none" : back.GetSymbolTypeId().TypeId,
                    ["dimension_types_set_to_project"] = fixedTypes, ["failed"] = failed,
                };
            });
        }
    }
}
