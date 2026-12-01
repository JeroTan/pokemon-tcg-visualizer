# Pokémon TCG Visualizer

A browser-based card catalog, deck builder and learning guide for the Pokémon Trading Card Game, where each person keeps their own decks under a local profile.

## People and ownership

**Profile**:
A named, local identity that owns a set of **Decks**. Profile names are unique, ignoring case.
_Avoid_: User, account, player

**Active Profile**:
The single **Profile** whose **Decks** are currently shown and edited.
_Avoid_: Current user, logged-in profile

## Cards

**Card**:
One specific printing of a card in the **Catalog**, identified by its set and collector number. Two Cards can share a **Card Name** and still be different Cards.
_Avoid_: Printing (as a separate term), card variant

**Card Name**:
The printed name of a **Card**, shared by every printing of it. Copy limits count by Card Name across all printings.
_Avoid_: Card title

**Catalog**:
The full set of **Cards** available to browse, sourced from TCGdex.
_Avoid_: Database, card list, collection

**Inventory**:
The screen that browses the **Catalog**. It does not record which Cards a person owns.
_Avoid_: Collection, binder

**Card Category**:
The top-level kind of a **Card**: Pokémon, Trainer or Energy.
_Avoid_: Card type (reserved for **Pokémon Type**)

**Pokémon Type**:
The elemental type of a Pokémon Card, such as Grass, Fire or Water.
_Avoid_: Element, color

**Evolution Stage**:
Where a Pokémon Card sits in its evolution line: Basic, Stage 1 or Stage 2.
_Avoid_: Level, tier

**Basic Pokémon**:
A Pokémon Card at the Basic **Evolution Stage**, which can be put into play directly.

**Trainer Category**:
The kind of a Trainer Card: Item, Supporter, Stadium or Pokémon Tool.
_Avoid_: Trainer type

**Basic Energy**:
An Energy Card that only provides one **Pokémon Type** of Energy and has no other effect. It is exempt from the same-name copy limit.
_Avoid_: Normal energy

**Special Energy**:
An Energy Card with its own rules text or effects. It follows the same-name copy limit.

**Regulation Mark**:
The letter printed on a **Card** that decides which **Formats** it may be played in.
_Avoid_: Rotation mark, set letter

## Decks and rules

**Deck**:
A named list of **Cards** and their quantities, owned by one **Profile** and built for one **Format**.
_Avoid_: List, build

**Format**:
A sanctioned way of playing that defines which **Cards** are legal: Standard or Expanded.
_Avoid_: Mode, ruleset

**Construction Rule**:
A rule every **Deck** must satisfy regardless of **Format**, such as deck size, the **Basic Pokémon** requirement and copy limits.
_Avoid_: Deck rule, validation rule

**Format Legality**:
Whether a **Card**, and therefore a **Deck**, may be played in a given **Format**. It is tracked separately from **Construction Rules**.
_Avoid_: Validity, legal status

**Violation**:
One specific reason a **Deck** fails a **Construction Rule** or **Format Legality**, shown to the person building it.
_Avoid_: Error, warning, issue

**Draft**:
A saved **Deck** that has at least one **Violation**.
_Avoid_: Invalid deck, incomplete deck

**Learning Card**:
A short explainer in the How to section covering one game concept.
_Avoid_: Tutorial, guide card
