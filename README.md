# Pokémon TCG Visualizer

A browser-based card catalog, deck builder and learning guide for the Pokémon Trading Card Game. This repository currently contains the project brief, agent instructions and project-local skills. Start in the **Claude · Project lead** chat in Orca when ready to plan or build.

## Product brief

| Area | Expected behavior |
| --- | --- |
| Profile | Put the profile control at the top right of the navigation bar. On first use, offer **Create profile** and ask for a name. Once profiles exist, provide a searchable dropdown to switch profiles or create another. |
| Inventory | Put **Inventory** in the left sidebar and show the full card catalog from TCGdex. A card printing has its own identity even when several printings share a name. |
| Decks | List the active profile’s decks. Support creating, viewing, renaming and deleting decks, and adding, removing and changing card quantities. Show the reason each deck fails validation. |
| How to | Put learning cards in the sidebar’s **How to** section. Cover core mechanics, Energy types and the distinction between Basic and Special Energy, Pokémon types and evolution stages, and Trainer categories such as Item, Supporter, Stadium and Pokémon Tool. |
| Storage | Persist profiles, the active profile and each profile’s decks in IndexedDB in the browser. Switching profiles should restore that profile’s deck list. |

## Deck rules to specify before implementation

Use the official rulebook to check deck size, the Basic Pokémon requirement, the same-name copy limit across printings, Basic Energy exceptions and card-specific restrictions. Decide with the owner which play format to support and whether incomplete decks may be saved as drafts. Track format legality separately from general deck construction. Document the source and effective date before calling a deck tournament-legal.

## References

- Card catalog and API documentation. [TCGdex](https://tcgdex.dev)
- Rules, rulebook and learning materials. [Pokémon TCG rules](https://www.pokemon.com/us/pokemon-tcg/rules)
- Coordinator, workers and approvals. [Project workflow](AGENTS.md)
