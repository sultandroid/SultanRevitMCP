---
name: samaya-masterformat-specs
description: Write CSI MasterFormat specifications for Samaya Factory work (museum setwork, showcases, joinery, cladding, metalwork, signage, lighting) as Word files in the Samaya Factory document style - one three-part section per file (General, Products, Execution) plus a specification register with the open TBC list. Use whenever the user asks for specs, specifications, master format, MasterFormat, CSI sections, "make specs for the setwork", "مواصفات" or "مواصفات فنية", or wants a section checked, added or reissued, even if they only say "the specs".
---

# MasterFormat specifications, Samaya Factory style

A content file (plain text in a small data format) goes through a checker, then a builder that makes the Word files. Change the content and rebuild. Do not edit the Word files by hand, because the next build overwrites them.

## Steps

1. **Collect the facts first**: approved drawings and sheets, the type schedule, the material register, factory rules, the client's requirements. Every size, class, quantity and product in a section needs a source in the project.
2. **Pick the sections** from [references/sections.md](references/sections.md). One subject lives in one section. Other sections point to it.
3. **Write the content**: copy [assets/example-content.mjs](assets/example-content.mjs) and [assets/example-project.json](assets/example-project.json) into the project and fill them. Keep them in the project, not in this repository.
4. **Check, build, look**:

   ```bash
   npm i docx            # once, in the working folder
   node <skill>/scripts/check_specs.mjs content.mjs "OldProject|OtherClient"
   node <skill>/scripts/build_specs.mjs content.mjs project.json "<project>/Specs/MasterFormat Specs"
   powershell -File <skill>/scripts/docx_to_pdf.ps1 -Docx <local copy> -Pdf <out.pdf>
   ```

   Look at every page as a picture before sending. The second argument of the checker is a pattern of names that must not appear, such as another project's.
5. **Report** the open TBC items and who must answer them. The register lists them.

## Writing rules

- Exactly three parts. Part 1 starts with SUMMARY: what the section covers and what it does not.
- Numbers in pairs: `10 12 00`, never `101200`.
- Short, plain sentences. One requirement per line. Say who approves and what proves it.
- **Never invent a value.** If the project gives none, write `TBC` and who decides. The builder prints TBC in red.
- Say when a value is assumed, such as a RAL code read from a render.
- Fire: name the fire-rated version of every board, laminate, fabric, film and acrylic (FR MDF, FR plywood, FR HPL), with the class the project asks for. Give the class of the finished build-up, not only the bare board. Do not promise a class for a material until its maker has a certificate.
- Named products end with "or approved equal", unless the client fixed the product.
- Limit the scope to the works in the contract. No "entire building", no "as required".
- No section sign, long dash or arrow. No internal issue codes. No contract clause numbers in the issued text.
- Quantities and sizes match the drawings. When a drawing changes, change the content and rebuild.
- Drafts are P01, P02. Formal issues are Rev 00 and up. No stamp on a draft.
- Check that a cited standard is current before formal issue.

## Content format

`S` is a list of `{no, t, g, p}`: number, title in capitals, what it applies to, and three lists of articles. An article is `[title, [items]]`. An item is:

| Item | Gives |
|---|---|
| `'text'` | A. B. C. |
| `['text', ['a', 'b']]` | A. with 1. 2. under it |
| `{w:[...], h:[...], r:[[...]]}` | table, widths in mm adding up to 170 |

`HOLD` (item, reference, status) and `OPEN` (item, who decides) fill the register. `project.json` can also give `logo`, a PNG path.

## Changing this skill

Rebuild the example after any change to the scripts and look at the pages. Keep project and client details out of this folder.
