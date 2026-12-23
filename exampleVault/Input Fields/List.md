---
list:
  - apple
  - banana
  - berries
  - https://github.com/
  - apple
list2:
  - "[[Other/Example Notes/Example Note with Image.md|Example Note with Image]]"
  - "[[Other/Example Notes/Example Note with Callouts.md|Example Note with Callouts]]"
list3:
  - Example Note with Image
  - Example Note with Callouts
  - Example Note with Embeds
list4:
  - Example Note with Callouts
  - Example Note with Image
  - Example Note with Embeds
list5:
  - "[[Other/Example Notes/Example Note with Embeds.md|Example Note with Embeds]]"
  - "[[Other/Example Notes/Example Note with Callouts.md|Example Note with Callouts]]"
list6:
  - ""
---

### List

Type an item and click **Add item**. Use the buttons on each row to edit, move, or remove it.

```meta-bind
INPUT[list(showcase):list]
```

`VIEW[{list}][link]`

```meta-bind
INPUT[list(showcase, multiLine):list]
```

### List Suggester

Use **Change item** to choose a different value. **Clear list** asks for confirmation before removing every item.

```meta-bind
INPUT[listSuggester(optionQuery(#example-note), showcase):list2]
```

`VIEW[{list2}][link]`

```meta-bind
INPUT[listSuggester(optionQuery(#example-note), useLinks(false), showcase):list3]
```

`VIEW[{list3}][link]`

### Inline List

Click the pencil to edit the list, then click **Save changes** to apply your edits.

Some text: `INPUT[inlineList:list5]` some more text

### Inline List Suggester

Click the pencil at the end of the list to add, change, reorder, or remove items, then click **Save changes**. Right-click an item for quick actions.

```meta-bind
INPUT[inlineListSuggester(optionQuery(#example-note), option(something, other), useLinks(false), showcase):list4]
```

Some text: `INPUT[inlineListSuggester(optionQuery(#example-note), option(something, other), useLinks(false)):list4]` some more text

`INPUT[inlineListSuggester(optionQuery(#example-note), option(something, other), allowOther):list5]` 

### Null Values

```meta-bind
INPUT[list(showcase):list6]
```
