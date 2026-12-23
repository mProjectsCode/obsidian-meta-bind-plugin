---
select: 1
select3: 2
multiSelect:
  - option 1
  - option 3
multiSelect2:
  - option 1
  - option 3
multiSelect3:
  - 1
  - 
  - false
topics:
  - Writing
  - Editing
  - Publishing
choiceClasses:
  - full-width
  - Wednesday
select2:
selectedTopics:
  - Writing
  - Editing
---

### Select

```meta-bind
INPUT[select(
option(1, option 1), 
option(2, option 2), 
option(3, option 3), 
showcase
):select]
```

```meta-bind
INPUT[select(
option(1, option 1), 
option(false, option 2), 
option(null, option 3), 
showcase
):select2]
```

```meta-bind
INPUT[select(
option(1, option 1), 
option(2, option 2), 
option(3, option 3), 
option(3, option 3), 
option(2, option 2), 
showcase
):select3]
```

### Multi Select

```meta-bind
INPUT[multiSelect(
option(option 1), 
option(option 2), 
option(option 3), 
option(option 3), 
option(option 2), 
showcase
):multiSelect2]
```

```meta-bind
INPUT[multiSelect(
option(1, option 1), 
option(false, option 2), 
option(null, option 3), 
showcase
):multiSelect3]
```

### Searchable list suggester

Use a list suggester to search and pick several values in one pass. With `allowOther`, you can also type a new value and choose **Add**.

```meta-bind
INPUT[listSuggester(allowOther, optionSource('property target:topics'), showcase):selectedTopics]
```

The inline variant edits the same list through its pencil button.

`INPUT[inlineListSuggester(allowOther, optionSource('property target:topics')):selectedTopics]`

Use `property target:"Configuration#topics"` to read a list from a configuration note. Use `property target:milestones of:project` to read the milestones list from the note stored in the current note's `project` property.

### Edit an item in a list

Bind to `choiceClasses[1]` to edit the second item while keeping the first item in the list.

`INPUT[inlineSelect(options(Monday, Tuesday, Wednesday, Thursday, Friday), appearance(plain)):choiceClasses[1]]`
