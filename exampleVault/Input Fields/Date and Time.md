---
time: 13:05
date2: 2024-09-29
date1: 2024-03-07
dateTime: 2024-03-13T15:07
---

### Date
```meta-bind
INPUT[date(showcase):date1]
```

### Date Picker

```meta-bind
INPUT[datePicker(showcase):date2]
```

```meta-bind
INPUT[datePicker(showcase, defaultValue(null)):date3]
```

### Time
```meta-bind
INPUT[time(showcase):time]
```


### Date Time
```meta-bind
INPUT[dateTime(showcase):dateTime]
```

### Plain appearance

- Date `INPUT[date(appearance(plain)):date1]`
- Date picker `INPUT[datePicker(appearance(plain)):date2]`
- Time `INPUT[time(appearance(plain)):time]`
- Date and time `INPUT[dateTime(appearance(plain)):dateTime]`
