/**
 * LETTER SCHEME: the one file to edit to use your own letters.
 *
 * Key   = sticker id "<piece>-<type>-<face>"
 *         piece: position name, faces in U/D, F/B, R/L order
 *                corners: UFR UFL UBR UBL DFR DFL DBR DBL
 *                edges:   UF UR UB UL DF DR DB DL FR FL BR BL
 *         type:  "corner" or "edge"
 *         face:  the face the sticker lies on (U D F B R L)
 *         Example: "UFR-corner-F" is the F-face sticker of the UFR corner.
 * Value = a single letter A–Z.
 *
 * Rules (checked at startup; problems show in a yellow bar on the page):
 *   - all 48 keys present (24 corner stickers + 24 edge stickers)
 *   - letters unique among corners and unique among edges
 *     (corners and edges may reuse letters, as Speffz does)
 *
 * Default: Speffz.
 */
export const SCHEME = {
  // ---- Corners ----
  // U face
  "UBL-corner-U": "A",
  "UBR-corner-U": "B",
  "UFR-corner-U": "C",
  "UFL-corner-U": "X",
  // L face
  "UBL-corner-L": "N",
  "UFL-corner-L": "O",
  "DFL-corner-L": "R",
  "DBL-corner-L": "P",
  // F face
  "UFL-corner-F": "D",
  "UFR-corner-F": "Q",
  "DFR-corner-F": "E",
  "DFL-corner-F": "F",
  // R face
  "UFR-corner-R": "Z",
  "UBR-corner-R": "G",
  "DBR-corner-R": "I",
  "DFR-corner-R": "H",
  // B face
  "UBR-corner-B": "J",
  "UBL-corner-B": "K",
  "DBL-corner-B": "M",
  "DBR-corner-B": "L",
  // D face
  "DFL-corner-D": "T",
  "DFR-corner-D": "S",
  "DBR-corner-D": "W",
  "DBL-corner-D": "U",

  // ---- Edges ----
  // U face
  "UB-edge-U": "A",
  "UR-edge-U": "B",
  "UF-edge-U": "C",
  "UL-edge-U": "D",
  // L face
  "UL-edge-L": "E",
  "FL-edge-L": "F",
  "DL-edge-L": "G",
  "BL-edge-L": "H",
  // F face
  "UF-edge-F": "I",
  "FR-edge-F": "J",
  "DF-edge-F": "K",
  "FL-edge-F": "L",
  // R face
  "UR-edge-R": "M",
  "BR-edge-R": "N",
  "DR-edge-R": "O",
  "FR-edge-R": "P",
  // B face
  "UB-edge-B": "Q",
  "BL-edge-B": "R",
  "DB-edge-B": "S",
  "BR-edge-B": "T",
  // D face
  "DF-edge-D": "U",
  "DR-edge-D": "V",
  "DB-edge-D": "W",
  "DL-edge-D": "X",
};
