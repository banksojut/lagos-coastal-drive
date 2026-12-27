# Advertising, v0.8.0
One registry (`data/billboards.json` to `app/billboard-registry.js`), one shader and one draw call for all faces. Existing hoardings and median poster boxes hand their faces to the same system, so nothing else paints an advert.

**Counts.** 31 listed sites resolve to 28 structures with 45 faces. 14 boards that were already in the game add 22 faces: six Ozumba hoardings with one face and eight median boxes with two. Total 42 structures, 67 faces.

**Merged.** B13 and B14; B15 and B16; B21 and B22. Each pair of listings describes one screen. B05 and B06 are listed as separate structures and stay separate.

## Artwork
`assets/campaign/Bridgepoint.png` is unchanged. `pipeline/mark.py` trims the empty outer white and embeds the pixels as they are. The mark is always whole, in its own proportions and colours. Motion stays in the margins. Very wide boards repeat the complete mark in equal bays. Test: `npm run test:ads` compares each face with the supplied file, square on, on all four tiers and through the whole cycle.

To change what a board shows, edit `assign` in `app/campaign.js`: `{"*":"bridgepoint","BP-FALOMO":"other"}` and add the artwork. Missing or invalid artwork falls back to Bridgepoint.

**Hosted updates.** `remote` is off. If you set `enabled` and an https `url`, a hosted build fetches a JSON manifest of the same shape and uses it only when it is valid and its version is higher. Image hosts must allow cross-origin use. The portable file never makes a request.

## Position and size
Boards stand on a verge, median or roof, clear of paved surface and buildings. Trees are kept out of the first 75 m of each sight line, as an assumption about how real sites are maintained. Sizes come from operator listings where given. See the register for the basis of each.

| Unresolved | State |
|---|---|
| B18 The Mayor | Pending. Not found on any map. The portrait pair listed on Admiralty Way is shown and may be another board |
| B02 | Road and direction listed, not the spot |
| B03 | "FTF Falomo" read as facing traffic from Falomo. Direction and footing not confirmed |
| B04 | Osborne Heights not located. Placed from the Foreshore Estate listing |
| B08 | No listing for this exact board. Size borrowed from the other Ahmadu Bello Way screens |
| B24 | No published size or footing |
| B27, B28, B29 | Position supported. Metres estimated, from pixels for B28 and B29 |
| B26 | Listings give 60 x 6.4 m. Aerial footage shows about a third of the roof, so 33 m is used |

Listings are advertisements, not surveys. No site was measured or photographed for this release.
