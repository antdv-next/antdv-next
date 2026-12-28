---
title: Component Changelog
---

## V1.9.0

Release Date: 2026-12-28

This release changes how Form sets values and keeps a group of data entry components in line with their bound value. `setFieldsValue`, `setFieldValue` and `setFields` no longer validate, so filling in data does not show errors right away, and Slider, Cascader, TreeSelect and ColorPicker always show the bound value. The new `useInjectFormItemContext` lets a custom form control validate even when it is not a direct child of the FormItem, and `showExpandAll` of Table supports tree data. Mounting and updating components costs less, and fixes synced from Ant Design are included. Also check these before upgrading: when ConfigProvider sets `tag.closable` or `tag.closeIcon`, tags without their own setting now show the close button, and `scroll`, `focus` and `blur` listeners of components such as Table and Radio that were never called before now run. It is released as a minor version because of the behavior changes.

> ⚠️ This release contains breaking changes — see the **Breaking Changes** section below.

**✨ Features**

* feat(form): add `useInjectFormItemContext`, also available as `Form.useInjectFormItemContext`, so that a custom form control that is not a direct child of the FormItem can get the field `id`, trigger the `change` / `blur` / `focus` validation and clear the validation result ([#1440](https://github.com/antdv-next/antdv-next/pull/1440))
* feat(table): `expandable.showExpandAll` supports tree data, with a header button that expands or collapses all levels on the current page (#60283, [#1429](https://github.com/antdv-next/antdv-next/pull/1429), [#1458](https://github.com/antdv-next/antdv-next/pull/1458)). Note: tables with tree data that already set `showExpandAll`, which had no effect before, now show this button in the header

**💥 Breaking Changes**

* **form**: `setFieldsValue`, `setFieldValue` and `setFields` only set values and no longer validate; they clear the old validation result of the fields that change, as in Ant Design, and `setFields` keeps the `errors` and `warnings` it is given. Code that relies on the validation has to call `validateFields` after setting the values. User input, changing `model` directly, and calling these methods in an event of the control itself, such as `change`, `input` or `blur`, still validate ([#1441](https://github.com/antdv-next/antdv-next/pull/1441))
* **form**: when `setFieldsValue` or `setFields` emits `fieldsChange`, the first argument only contains the written fields, so use the second argument when you need all fields; `setFieldValue` emits `valuesChange` once per call ([#1441](https://github.com/antdv-next/antdv-next/pull/1441))
* **slider, cascader, tree-select, color-picker**: the bound `value` is shown when it is not updated, instead of what the user just picked. A control that gets `value` without updating it keeps showing that value; updating the `value` of Slider only in `changeComplete` no longer works, as it receives the old bound value when dragging ends, so use `v-model:value` or update it in `change` ([#1446](https://github.com/antdv-next/antdv-next/pull/1446), [#1461](https://github.com/antdv-next/antdv-next/pull/1461))
* **rate, slider, checkbox, tree-select, cascader, color-picker, switch**: `v-model` is updated before `change` is emitted, so a value set in `change` is no longer overwritten. Reading `v-model` in `change` of these controls (for Checkbox, only Checkbox.Group) now returns the new value ([#1441](https://github.com/antdv-next/antdv-next/pull/1441))

**🐞 Fixes**

* fix(form): `setFieldsValue` with a dotted key such as `users.0.first` no longer replaces the whole list, and `'list.0'` matches `['list', 0]`; `setFields` keeps `touched: false`; `validateFields`, `clearValidate`, `resetFields` and `setFields` reach all FormItems that share a name; when `blur` of a control changes the value, the blur validation uses the changed value; setting a derived value of every row with `setFieldValue` in a deep watcher no longer triggers the watcher endlessly ([#1441](https://github.com/antdv-next/antdv-next/pull/1441))
* fix(form): after `resetFields`, the next change is no longer ignored when the value was restored right away, and a row that was just removed is not added back; in a dynamic list with stable row keys, resetting or setting values while rows are added, removed or moved no longer causes wrong or missing validation, and the errors of other rows collected by a parent FormItem are no longer lost ([#1441](https://github.com/antdv-next/antdv-next/pull/1441))
* fix(form): `scrollToFirstError` scrolls to the first visible invalid field on the page instead of a later one after fields were added or removed, and also scrolls when the first invalid field is not rendered (#60269, [#1451](https://github.com/antdv-next/antdv-next/pull/1451)); when several Forms without a `name` share field names, `scrollToFirstError`, `scrollToField` and `focusField` no longer reach a field of another Form ([#1459](https://github.com/antdv-next/antdv-next/pull/1459))
* fix(radio, segmented, input, checkbox): Radio, Radio.Group, Segmented and Input.OTP can validate on blur: Radio, Radio.Group and Segmented emit `focus` and `blur`, and Input.OTP gets a `blur` event; Radio.Group, Segmented and Input.OTP only emit `blur` when the focus leaves the whole control; Checkbox no longer validates twice on blur ([#1441](https://github.com/antdv-next/antdv-next/pull/1441))
* fix(radio): RadioButton emits `change`, `click`, `focus`, `blur`, `mouseenter`, `mouseleave` and `update:checked`, so `v-model:checked` works ([#1441](https://github.com/antdv-next/antdv-next/pull/1441), [#1445](https://github.com/antdv-next/antdv-next/pull/1445))
* fix(slider): dragging the range track no longer moves it faster than the mouse; handles stop following the mouse after a native browser drag interrupts the dragging; with `range.editable`, pressing Delete or Backspace removes the focused handle instead of the first one, and emits `changeComplete` ([#1461](https://github.com/antdv-next/antdv-next/pull/1461))
* fix(slider, color-picker): dragging works when they are rendered inside an iframe ([#1418](https://github.com/antdv-next/antdv-next/pull/1418), [#1429](https://github.com/antdv-next/antdv-next/pull/1429)); pressing the right or middle mouse button on Slider no longer changes the value ([#1429](https://github.com/antdv-next/antdv-next/pull/1429)); with `draggableTrack`, dragging the track no longer gives decimals such as `0.30000000000000004` ([#1418](https://github.com/antdv-next/antdv-next/pull/1418))
* fix(rate): with `allowHalf`, pressing Enter no longer selects half a star less in WebKit browsers such as Safari ([#1461](https://github.com/antdv-next/antdv-next/pull/1461))
* fix(table): when `onHeaderCell` of several sortable columns returns the same object, clicking one column no longer sorts the others as well (#60272, [#1425](https://github.com/antdv-next/antdv-next/pull/1425)); the `scroll` event fires when the table body scrolls, and with `virtual` only vertical scrolling triggers it ([#1405](https://github.com/antdv-next/antdv-next/pull/1405)). Note: existing `scroll` listeners, which were never called before, now run on scroll
* fix(tag): a Tag without its own `closable` and `closeIcon` follows `tag.closable` and `tag.closeIcon` of ConfigProvider ([#1417](https://github.com/antdv-next/antdv-next/pull/1417)). Note: if you already configure either of them, even `tag.closeIcon` only to customize the icon, these tags now show the close button; set `:closable="false"` where it is not wanted
* fix(pagination): with `responsive`, a Pagination without a size is small again on narrow screens, including the page size select (#60246, [#1412](https://github.com/antdv-next/antdv-next/pull/1412)); `pagination` of ConfigProvider supports `totalBoundaryShowSizeChanger`, and its types accept `classes` and `styles` ([#1460](https://github.com/antdv-next/antdv-next/pull/1460))
* fix(popover, popconfirm): when the default slot has several children, all of them are rendered inside one `span` instead of only the first one ([#1456](https://github.com/antdv-next/antdv-next/pull/1456)); PurePanel of Popover supports the `title` slot ([#1457](https://github.com/antdv-next/antdv-next/pull/1457))
* fix(popconfirm): `popupClick` also fires when the arrow or the padding of the popup is clicked (#59440, [#1454](https://github.com/antdv-next/antdv-next/pull/1454)); an empty `okText` or `cancelText` shows the default text of the locale instead of a blank button ([#1439](https://github.com/antdv-next/antdv-next/pull/1439))
* fix(dropdown, select, tooltip): an open popup no longer jumps to the top-left corner or loses the width matched to its trigger when the trigger is hidden ([#1429](https://github.com/antdv-next/antdv-next/pull/1429))
* fix(dropdown): when `popupRender` returns several root nodes, such as a heading before the menu, Tab and `autoFocus` move the focus to the menu, and Escape in a popup submenu no longer closes the whole dropdown ([#1418](https://github.com/antdv-next/antdv-next/pull/1418))
* fix(modal, drawer, notification): `closable` set to `null` counts as unset and follows `closable` of ConfigProvider, instead of always showing the close button ([#1407](https://github.com/antdv-next/antdv-next/pull/1407))
* fix(drawer): a hidden Drawer with `forceRender` no longer responds to Escape, no longer prevents other drawers from closing with Escape, and no longer locks page scroll ([#1403](https://github.com/antdv-next/antdv-next/pull/1403))
* fix(select): with `fieldNames.value`, opening the dropdown activates the selected option, selected options can still be removed with the keyboard once `maxCount` is reached, and `aria-selected` matches the selection ([#1403](https://github.com/antdv-next/antdv-next/pull/1403))
* fix(mentions): typing an email address after `@` keeps the full search text instead of starting again from the second `@` ([#1418](https://github.com/antdv-next/antdv-next/pull/1418))
* fix(input-number): pressing the right or middle mouse button on the step buttons no longer changes the value ([#1403](https://github.com/antdv-next/antdv-next/pull/1403))
* fix(virtual-list): on touch screens, touching a virtual list again stops its momentum scrolling ([#1403](https://github.com/antdv-next/antdv-next/pull/1403))
* fix(upload): there is no unhandled rejection anymore when the promise returned by `onRemove` is rejected; the file is still kept (#60213, [#1421](https://github.com/antdv-next/antdv-next/pull/1421))
* fix(typography): the `edit:start`, `edit:change`, `edit:cancel` and `edit:end` events of Text, Title, Paragraph and Link are now emitted ([#1416](https://github.com/antdv-next/antdv-next/pull/1416)); when `editable.tooltip` is not a string, the `aria-label` of the edit button uses the locale text instead of being empty (#60172, [#1422](https://github.com/antdv-next/antdv-next/pull/1422))
* fix(grid): `gutter` of Row accepts strings with units such as `2rem` and `1vw`, also in the array form, instead of ignoring them or logging a prop type warning ([#1398](https://github.com/antdv-next/antdv-next/pull/1398)). Note: strings with units that had no effect before are now applied as spacing, and a negative horizontal gutter adds left and right margins to Row, which may change the layout
* fix(masonry): a vertical spacing of `0` in an array `gutter` is kept instead of being replaced by the horizontal spacing ([#1381](https://github.com/antdv-next/antdv-next/pull/1381)). Note: a Masonry that already uses a value such as `[8, 0]` loses its vertical spacing
* fix(card): `tabBarExtraContent` in `tabProps` takes effect; the `tabBarExtraContent` prop and slot of Card itself take precedence (#59688, [#1436](https://github.com/antdv-next/antdv-next/pull/1436)). Note: content that was set but ignored before is now shown
* fix(skeleton): the `style` set in `avatar`, `title` and `paragraph` is no longer overridden by the same properties in `styles` (#60302, [#1438](https://github.com/antdv-next/antdv-next/pull/1438)). Note: the appearance may change when both set the same property
* fix(space): children are no longer remounted when `classes.item` changes, so inputs inside keep their focus (#60295, [#1435](https://github.com/antdv-next/antdv-next/pull/1435))
* fix(progress): with `steps`, some percentages no longer highlight one step too few because of float error, e.g. 29% of 50 steps now highlights 15 instead of 14; with `Math.ceil` as `rounding`, they no longer highlight one too many (#60219, [#1411](https://github.com/antdv-next/antdv-next/pull/1411))
* fix(progress): gradient stops of circular progress are sorted by percentage, whatever their order in `strokeColor`; a `direction` passed along with the percentages is ignored and no longer breaks the gradient ([#1418](https://github.com/antdv-next/antdv-next/pull/1418))
* fix(modal, transfer, input, auto-complete): `classes` and `styles` functions receive the inherited values: `centered` in Modal (#60330, [#1452](https://github.com/antdv-next/antdv-next/pull/1452)), `status` in Transfer (#60301, [#1437](https://github.com/antdv-next/antdv-next/pull/1437)), `size` and `disabled` in Input.Search and Input.OTP (#60239, [#1426](https://github.com/antdv-next/antdv-next/pull/1426)), and `size`, `disabled`, `status` and `variant` in AutoComplete (#60256, [#1394](https://github.com/antdv-next/antdv-next/pull/1394))
* fix(message): the arguments of methods such as `message.success` and `message.error` are type-checked instead of being treated as `any` ([#1383](https://github.com/antdv-next/antdv-next/pull/1383)). Note: wrong arguments that were accepted before, such as a misspelled property, are now reported as type errors
* fix(button): `ButtonProps` includes the types of native `button` / `a` attributes and events, so `onMouseenter`, `onFocus` and others no longer cause type errors in TSX ([#1384](https://github.com/antdv-next/antdv-next/pull/1384))
* fix(slider): passing `aria-*`, `data-*` and other extra attributes in templates no longer causes type errors ([#1400](https://github.com/antdv-next/antdv-next/pull/1400))
* fix(cssinjs): with a `container` inside the page set on StyleProvider, its `@layer` and animation styles are no longer moved to `document.head` or removed when `createCache()` is called again ([#1431](https://github.com/antdv-next/antdv-next/pull/1431))
* fix(locale): correct the ar_EG copy of Form validation, Table sorting and selection menu, Typography and the Upload error (#60258, #60312, [#1391](https://github.com/antdv-next/antdv-next/pull/1391), [#1447](https://github.com/antdv-next/antdv-next/pull/1447)); correct the az_AZ copy of the selection actions in Table and Transfer, the item unit of Transfer and the range placeholder of TimePicker (#60318, #60319, [#1449](https://github.com/antdv-next/antdv-next/pull/1449), [#1450](https://github.com/antdv-next/antdv-next/pull/1450))
* fix(locale): translate the accessible name of the Pagination page size select in az_AZ ([#1461](https://github.com/antdv-next/antdv-next/pull/1461))

**⚡ Performance**

* perf: component instances with the same configuration share their style entries, and unnecessary renders are avoided. Over 53 test scenes in production builds, mounting takes about 15% less time and updates from a parent about 20% less; a feed of 150 posts mounts in 333 ms instead of 421 ms and uses 42 MB of memory instead of 57 MB ([#1386](https://github.com/antdv-next/antdv-next/pull/1386), [#1403](https://github.com/antdv-next/antdv-next/pull/1403))
* perf(button, checkbox, radio, switch, rate, space, alert, descriptions, modal, drawer, tooltip): fewer unnecessary renders when a parent updates, e.g. 1 instead of 3 for each Checkbox, Radio and Space, and 3 instead of 7 for Modal and Drawer ([#1386](https://github.com/antdv-next/antdv-next/pull/1386))
* perf(date-picker, time-picker): fewer renders when the value changes, and updating 50 RangePickers at once takes about 48% less time ([#1386](https://github.com/antdv-next/antdv-next/pull/1386), [#1403](https://github.com/antdv-next/antdv-next/pull/1403))
* perf(form): when the configuration of Form changes, only the FormItems that use the changed part update, not all of them ([#1386](https://github.com/antdv-next/antdv-next/pull/1386))
* perf(table): reduce the cost of collecting filter values when there are many nested filter options (#60268, [#1409](https://github.com/antdv-next/antdv-next/pull/1409))
* perf(avatar): breakpoints are no longer observed when `size` is not a responsive object (#60267, [#1396](https://github.com/antdv-next/antdv-next/pull/1396))

**📖 Documentation**

* docs(form): the dynamic list demos use stable row keys, so errors no longer move to other rows when rows are added or removed; the modal form demos restore the initial values when opened again; fix the register and dynamic rule demos; describe how `setFields`, `setFieldValue` and `setFieldsValue` treat validation ([#1441](https://github.com/antdv-next/antdv-next/pull/1441))
* docs: add the missing descriptions of ref methods and properties, such as `scrollTo` and `nativeElement`, of Input, TextArea, Input.OTP, Select, AutoComplete, TreeSelect, Carousel, DatePicker, TimePicker and Mentions (#60254, #60270, #60271, #60287, [#1392](https://github.com/antdv-next/antdv-next/pull/1392), [#1413](https://github.com/antdv-next/antdv-next/pull/1413), [#1423](https://github.com/antdv-next/antdv-next/pull/1423), [#1433](https://github.com/antdv-next/antdv-next/pull/1433))
* docs: correct the default `align` of Row to `stretch`, and document the defaults of `blockNode` and `showIcon` of DirectoryTree, `disabled` of CheckableTag, `offsetSummary` in `sticky` of Table and the `'replace'` option of `onItemSelectAll` of Transfer (#60212, #60231, #60243, #60285, #60315, [#1393](https://github.com/antdv-next/antdv-next/pull/1393), [#1410](https://github.com/antdv-next/antdv-next/pull/1410), [#1414](https://github.com/antdv-next/antdv-next/pull/1414), [#1432](https://github.com/antdv-next/antdv-next/pull/1432), [#1448](https://github.com/antdv-next/antdv-next/pull/1448))
* docs(table, tree, typography, upload): list `onRow` / `onHeaderRow` of Table, `onRemove` of Upload and the `editable` and `ellipsis` callbacks of Typography as props instead of events; correct the drag event names of Tree and add its `doubleClick` event; correct the spelling of `editable.maxLength` and the parameter order of the `expand` event of Typography ([#1406](https://github.com/antdv-next/antdv-next/pull/1406))
* docs(tree): document `filterTreeNode` instead of `filterAntTreeNode`, which has no effect and is now marked as deprecated in the types (#60242, [#1424](https://github.com/antdv-next/antdv-next/pull/1424))
* docs(mentions): the auto size demo grows to at most four rows, and explains that multiple lines can still be entered with `:rows="1"` (#60245, [#1395](https://github.com/antdv-next/antdv-next/pull/1395))
* docs(site): add Christmas (`/christmas`) and New Year (`/new-year`) easter egg pages, with snow or fireworks on the site during the holidays ([#1389](https://github.com/antdv-next/antdv-next/pull/1389), [#1390](https://github.com/antdv-next/antdv-next/pull/1390), [#1404](https://github.com/antdv-next/antdv-next/pull/1404), [#1428](https://github.com/antdv-next/antdv-next/pull/1428)); the 1024 console easter egg is printed only on Programmer's Day

**🛠 Refactor & Maintenance**

* chore(sync): move the ant-design upstream cursor to `a16567025`

**🧰 Infrastructure & Dependencies**

* chore(deps): upgrade `@antdv-next/cssinjs` to 1.3.0
* chore(deps): upgrade `@v-c/*`, including `@v-c/table` to 1.3.18, `@v-c/picker` to 1.7.12, `@v-c/select` to 1.3.11, `@v-c/slider` to 1.1.17 and `@v-c/trigger` to 1.1.16 ([#1403](https://github.com/antdv-next/antdv-next/pull/1403), [#1418](https://github.com/antdv-next/antdv-next/pull/1418), [#1429](https://github.com/antdv-next/antdv-next/pull/1429), [#1461](https://github.com/antdv-next/antdv-next/pull/1461))
* chore(deps): upgrade `es-toolkit` to 1.53.1, which clears the GHSA-mc5p-3gj7-h877 audit warning ([#1401](https://github.com/antdv-next/antdv-next/pull/1401))

## V1.8.7

Release Date: 2026-12-22

This is a patch release that mostly improves performance and fixes bugs. Interactions such as selecting, filtering and editing in a large Table, or hovering a Menu, only update what changes and take much less time, and Image loads the preview original only when the preview opens. Affix no longer flips around the threshold, Slider no longer freezes with `pushable`, and popups are no longer misplaced or shaking in a narrow container. Check these before upgrading: non-reactive data read in content is no longer refreshed as a side effect of hovering, scrolling or changing other items, `classes.source` and `classes.target` of Transfer take effect, the `change` event of TreeSelect keeps half-checked values with `treeCheckStrictly`, and the `itemRender` slot of Listy takes precedence over the prop. It also includes fixes synced from Ant Design.

**✨ Features**

* feat(mentions): Mentions supports the `pressEnter`, `keydown`, `keyup`, `input`, `clear` and `resize` events ([#1360](https://github.com/antdv-next/antdv-next/pull/1360))

**🐞 Fixes**

* fix(affix): Affix no longer flips between fixed and not fixed around the threshold, and content that is plain text or a component with several root nodes no longer throws and gets fixed ([#1380](https://github.com/antdv-next/antdv-next/pull/1380)). Note: when the content has margins, what follows no longer jumps once it is fixed, so check pages that compensate for it
* fix(slider): with `pushable` and marks outside `min` / `max`, clicking, dragging or pressing arrow keys no longer freezes the page; with `step` set to `null`, only marks can be selected ([#1380](https://github.com/antdv-next/antdv-next/pull/1380)); the payload types of `change`, `update:value` and `changeComplete` are a number or an array depending on `range` ([#1362](https://github.com/antdv-next/antdv-next/pull/1362))
* fix(select, dropdown, tooltip): popups are no longer misplaced or shaking in a narrow container or near its right edge ([#1380](https://github.com/antdv-next/antdv-next/pull/1380))
* fix(table): lowercase `onMouseenter` and `onMouseleave` in `onCell` are called once per event ([#1380](https://github.com/antdv-next/antdv-next/pull/1380))
* fix(tree-select): with `treeCheckStrictly`, the `change` event no longer loses half-checked values, and `extra.preValue` is the value before the change; a selected node that is removed from `treeData` keeps its label instead of showing the raw value ([#1380](https://github.com/antdv-next/antdv-next/pull/1380))
* fix(transfer): `classes.source` and `classes.target` take effect ([#1380](https://github.com/antdv-next/antdv-next/pull/1380)). Note: class names that were set but ignored before are now applied, which may change the appearance
* fix(upload): thumbnails in the picture list show as soon as they are generated ([#1380](https://github.com/antdv-next/antdv-next/pull/1380)); UploadDragger has types for its event listeners ([#1361](https://github.com/antdv-next/antdv-next/pull/1361))
* fix(message): PurePanel gets back its card styles such as background, radius and shadow ([#1372](https://github.com/antdv-next/antdv-next/pull/1372))
* fix(menu): the events of MenuItem and SubMenu are declared as emits, and the `MenuItemEmits` and `SubMenuEmits` types are exported ([#1369](https://github.com/antdv-next/antdv-next/pull/1369)); items no longer react to hover after becoming disabled ([#1353](https://github.com/antdv-next/antdv-next/pull/1353))
* fix(listy): Listy renders the item itself instead of throwing when neither the `itemRender` prop nor the slot is given, and the slot takes precedence when both are ([#1358](https://github.com/antdv-next/antdv-next/pull/1358))
* fix(segmented, mentions): `classes` and `styles` functions receive the size inherited from ConfigProvider (#60207, #60240, [#1366](https://github.com/antdv-next/antdv-next/pull/1366), [#1367](https://github.com/antdv-next/antdv-next/pull/1367)); the own `prefixCls` of Segmented takes effect ([#1359](https://github.com/antdv-next/antdv-next/pull/1359))
* fix(cssinjs): an object passed as `getDefaultToken` of `genStyleHooks` is no longer overwritten, which broke its styles ([#1380](https://github.com/antdv-next/antdv-next/pull/1380))
* fix(types): the types of Tag, Skeleton and their subcomponents can be imported from the package entry ([#1371](https://github.com/antdv-next/antdv-next/pull/1371))
* fix(locale): add the OTP cell labels to tr_TR, fi_FI, hi_IN and az_AZ, and the clear button label to az_AZ (#60223, #60238, [#1363](https://github.com/antdv-next/antdv-next/pull/1363), [#1375](https://github.com/antdv-next/antdv-next/pull/1375)); clarify the tr_TR copy of Table and Transfer that read like deleting data (#60237, [#1374](https://github.com/antdv-next/antdv-next/pull/1374))

**⚡ Performance**

* perf(table): selecting, filtering, expanding and horizontal scrolling only update the rows and cells that change, which matters most with large data: with 1000 rows, selecting a row takes about 85% less time and editing a row while a filter is active about 95% less ([#1380](https://github.com/antdv-next/antdv-next/pull/1380)); cells whose hover state does not change no longer render again when sorting and filtering ([#1353](https://github.com/antdv-next/antdv-next/pull/1353))
* perf(menu): hovering, selecting and expanding only update the items whose state changes, and hovering a menu with 200 items takes about 90% less time ([#1380](https://github.com/antdv-next/antdv-next/pull/1380))
* perf(image): the preview original is loaded only when the preview opens ([#1380](https://github.com/antdv-next/antdv-next/pull/1380)). Note: loading may be visible when a large image is opened for the first time
* perf(date-picker, time-picker): hovering, mounting and updating are cheaper, and the panel is created when it is first opened ([#1352](https://github.com/antdv-next/antdv-next/pull/1352), [#1353](https://github.com/antdv-next/antdv-next/pull/1353), [#1380](https://github.com/antdv-next/antdv-next/pull/1380))
* perf(select, tree-select, cascader, tree): options are processed when the dropdown opens, and selected values are looked up by index ([#1380](https://github.com/antdv-next/antdv-next/pull/1380)); tree nodes whose state does not change no longer render again ([#1352](https://github.com/antdv-next/antdv-next/pull/1352), [#1353](https://github.com/antdv-next/antdv-next/pull/1353))
* perf(config-provider): components update only when the config they use changes, and an inline `theme` with the same content no longer triggers updates; switching themes takes about 20% less time ([#1380](https://github.com/antdv-next/antdv-next/pull/1380))
* perf(cssinjs): generated styles are reused when a component mounts again after all its instances were unmounted, e.g. when returning to a route ([#1380](https://github.com/antdv-next/antdv-next/pull/1380))
* perf(splitter, collapse, masonry, slider, carousel): content that does not change is no longer rendered again when dragging, expanding, laying out or switching ([#1380](https://github.com/antdv-next/antdv-next/pull/1380))
* perf(form): resetting fields only writes the values that change ([#1380](https://github.com/antdv-next/antdv-next/pull/1380)), and the data of all fields is no longer built when nothing listens to `fieldsChange` ([#1352](https://github.com/antdv-next/antdv-next/pull/1352))
* perf(transfer, checkbox): selecting only updates the options that change ([#1380](https://github.com/antdv-next/antdv-next/pull/1380)), and button states and value order are computed faster with many options (#60202, #60229, [#1376](https://github.com/antdv-next/antdv-next/pull/1376), [#1377](https://github.com/antdv-next/antdv-next/pull/1377))
* perf(grid): Row no longer listens to breakpoints without a responsive `align`, `justify` or `gutter` (#60200, [#1378](https://github.com/antdv-next/antdv-next/pull/1378)), and components mounted together share their breakpoint listeners ([#1380](https://github.com/antdv-next/antdv-next/pull/1380))
* perf(button, radio, switch, tag, modal, tabs, upload, anchor, statistic, notification): fewer unnecessary renders ([#1352](https://github.com/antdv-next/antdv-next/pull/1352), [#1353](https://github.com/antdv-next/antdv-next/pull/1353), [#1380](https://github.com/antdv-next/antdv-next/pull/1380))

**📖 Documentation**

* docs: correct the types of ColorPicker, Message, Image and TimePicker, and add missing API rows of Anchor, Input, Skeleton, Steps and Drawer ([#1350](https://github.com/antdv-next/antdv-next/pull/1350), [#1356](https://github.com/antdv-next/antdv-next/pull/1356), [#1364](https://github.com/antdv-next/antdv-next/pull/1364), [#1365](https://github.com/antdv-next/antdv-next/pull/1365), [#1373](https://github.com/antdv-next/antdv-next/pull/1373))
* docs(divider): demos use `vertical` and `start` / `end` ([#1355](https://github.com/antdv-next/antdv-next/pull/1355))
* docs: the sticky header demo of Table sticks to the top of the documentation site again
* docs(blog): add a post that introduces Vane ([#1354](https://github.com/antdv-next/antdv-next/pull/1354))

**🛠 Refactor & Maintenance**

* chore(sync): move the ant-design upstream cursor to `bc322562c`

**🧰 Infrastructure & Dependencies**

* chore(deps): upgrade `@antdv-next/cssinjs` to 1.2.2
* chore(deps): upgrade `@v-c/*`, including `@v-c/table` to 1.3.17, `@v-c/menu` to 1.4.13, `@v-c/picker` to 1.7.11, `@v-c/select` to 1.3.10 and `@v-c/trigger` to 1.1.15 ([#1353](https://github.com/antdv-next/antdv-next/pull/1353), [#1380](https://github.com/antdv-next/antdv-next/pull/1380))

## V1.8.6

Release Date: 2026-12-19

This is a patch release that mostly fixes bugs and improves performance. RangePicker commits a typed date when it is left, instead of showing the new date while the value stays old. Slots, options and columns that change later now update in many components, and shared icons no longer show only once in server-rendered apps. Radio.Group supports object option values, and `setFieldsValue` of Form no longer changes the objects passed to it. Check these before upgrading: the `fallback` slot of Image is removed, `XxxEmits` types are type aliases, the Table cell slots no longer apply to the selection and expand columns, the `itemRender` slot of Listy no longer gets `index`, and DatePicker triggers `blur` once per blur. It also includes fixes synced from Ant Design.

**✨ Features**

* feat(input): Input.OTP supports `autoComplete`, which sets the `autocomplete` attribute of every cell, e.g. `one-time-code` to autofill a code from a text message ([#1333](https://github.com/antdv-next/antdv-next/pull/1333))

**🐞 Fixes**

* fix(date-picker): RangePicker commits a typed date when it is left by clicking outside or with Tab, instead of showing the new date while the value stays old; a date that is invalid, or that a controlled parent does not accept, is replaced by the committed value on leaving ([#1347](https://github.com/antdv-next/antdv-next/pull/1347), [#1348](https://github.com/antdv-next/antdv-next/pull/1348)); DatePicker and RangePicker trigger `blur` once per blur, and close the popup when the focus leaves from the clear button ([#1348](https://github.com/antdv-next/antdv-next/pull/1348)); switching fields in RangePicker or entering it again no longer moves the focus or the typed text to the other field ([#1307](https://github.com/antdv-next/antdv-next/pull/1307), [#1310](https://github.com/antdv-next/antdv-next/pull/1310))
* fix(image): the `fallback` slot is removed, as its content was rendered as `src="[object Object]"` ([#1291](https://github.com/antdv-next/antdv-next/pull/1291)). Note: this is a breaking change, use the `fallback` prop instead
* fix(image): Image.PreviewGroup no longer freezes the page when an image has a `placeholder` slot, an inline `preview` object or a `src` that changes in every render, and a placeholder no longer covers a loaded image whose load event was missed ([#1294](https://github.com/antdv-next/antdv-next/pull/1294)); with `fallback`, the `error` event fires and reports the failing address ([#1307](https://github.com/antdv-next/antdv-next/pull/1307)); a `placeholder` added while the image is loading is shown ([#1279](https://github.com/antdv-next/antdv-next/pull/1279)); the `actionsRender` slot takes effect and the `imageRender` slot type includes its parameters ([#1276](https://github.com/antdv-next/antdv-next/pull/1276), [#1295](https://github.com/antdv-next/antdv-next/pull/1295))
* fix(table): the `bodyCell`, `headerCell`, `expandedRowRender`, `filterIcon` and `filterDropdown` slots refresh when they are added or replaced later ([#1266](https://github.com/antdv-next/antdv-next/pull/1266)), and `bodyCell` no longer keeps the old title and custom fields after `columns` changes ([#1268](https://github.com/antdv-next/antdv-next/pull/1268)); on columns with `sorter` or filters, `column.title` in `bodyCell` and `headerCell` is the plain title instead of the header content with its controls ([#1267](https://github.com/antdv-next/antdv-next/pull/1267), [#1274](https://github.com/antdv-next/antdv-next/pull/1274)). Note: render `text` in `headerCell` to keep the sorter and filter icons
* fix(table): `bodyCell`, `headerCell` and `transformCellText` no longer apply to the selection and expand columns ([#1317](https://github.com/antdv-next/antdv-next/pull/1317)). Note: to customize these columns, use `rowSelection.renderCell`, `rowSelection.columnTitle` or `expandable.columnTitle`
* fix(table): numeric and boolean `defaultFilteredValue` survive sorting, and filter values such as `0` and `'0'` are told apart (#59926, [#1316](https://github.com/antdv-next/antdv-next/pull/1316)); columns with `dataIndex` 0 keep their sorting and filtering state (#60191, [#1343](https://github.com/antdv-next/antdv-next/pull/1343)); with `preserveSelectedRowKeys` and `checkStrictly: false`, selected keys of records that are not loaded are no longer dropped and callbacks no longer receive `undefined` rows (#59856, [#1314](https://github.com/antdv-next/antdv-next/pull/1314)); `onSelectMultiple` reports the right direction for Shift selection (#59967, [#1283](https://github.com/antdv-next/antdv-next/pull/1283))
* fix: slot content updates when a slot is added, removed or replaced in Badge, BackTop, Breadcrumb, Collapse, Descriptions, Drawer, Modal, Table, Tabs, Tag, Timeline, Transfer and Pagination ([#1266](https://github.com/antdv-next/antdv-next/pull/1266), [#1276](https://github.com/antdv-next/antdv-next/pull/1276)); TreeSelect node children and the Timeline `pending` / `pendingDot`, InputNumber `addonBefore` / `addonAfter` and MenuItem `extra` slots are rendered ([#1276](https://github.com/antdv-next/antdv-next/pull/1276))
* fix: options and nodes passed as children of Select, AutoComplete, Tree and DirectoryTree update when their label or `disabled` changes; `a-select-opt-group` keeps its options and `a-mentions-option` is shown; the Input `clearIcon` slot updates ([#1278](https://github.com/antdv-next/antdv-next/pull/1278)); Listy, Tree, QRCode and Carousel update after their props or slots change ([#1268](https://github.com/antdv-next/antdv-next/pull/1268), [#1318](https://github.com/antdv-next/antdv-next/pull/1318))
* fix(ssr): in server-rendered apps, icons shared by several items, and icons and components in the labels of Menu, Select, TreeSelect, Tree, Cascader and Tabs, no longer show only once ([#1317](https://github.com/antdv-next/antdv-next/pull/1317), [#1318](https://github.com/antdv-next/antdv-next/pull/1318)); Table rows and cells keep their classes, Dropdown with `open` no longer throws, and gradient Progress circles no longer share one gradient ([#1318](https://github.com/antdv-next/antdv-next/pull/1318)); TextArea no longer outputs a `defaultvalue` attribute ([#1323](https://github.com/antdv-next/antdv-next/pull/1323)); Listy no longer throws with the `itemRender` slot. Note: that slot no longer gets `index` ([#1317](https://github.com/antdv-next/antdv-next/pull/1317))
* fix(form): `setFieldsValue` no longer mutates object field values in place, so option objects passed to Radio or Select stay unchanged ([#1336](https://github.com/antdv-next/antdv-next/pull/1336)); Form does not scroll when `scrollToFirstError` is `false`, and no empty `.ant-form-item-additional` is rendered without help, validation message and extra ([#1269](https://github.com/antdv-next/antdv-next/pull/1269)); `form.variant` of ConfigProvider applies to the fields (#59442, [#1302](https://github.com/antdv-next/antdv-next/pull/1302)); Form.Item keeps the `aria-describedby` of the control and only references help and extra that are rendered (#60096, #60120, [#1270](https://github.com/antdv-next/antdv-next/pull/1270), [#1326](https://github.com/antdv-next/antdv-next/pull/1326))
* fix(radio, checkbox): Radio.Group checks options whose value is an object and no longer emits `change` when the selected one is picked again ([#1335](https://github.com/antdv-next/antdv-next/pull/1335)), and number and string option values with the same text no longer get duplicate keys (#60035, [#1249](https://github.com/antdv-next/antdv-next/pull/1249)); Checkbox.Group no longer loses earlier selections when option values are objects ([#1317](https://github.com/antdv-next/antdv-next/pull/1317)), and keeps a value shared by several options when one of them unmounts (#59988, [#1285](https://github.com/antdv-next/antdv-next/pull/1285))
* fix(modal): Modal.confirm calls `onCancel` once when closed by the close icon, the mask or Esc, uses the `onCancel` and `afterClose` passed to `update`, and no longer throws on `destroy` without motion ([#1266](https://github.com/antdv-next/antdv-next/pull/1266)); destroying a closed `useModal` modal no longer calls `afterClose` again ([#1317](https://github.com/antdv-next/antdv-next/pull/1317)); Modal and Popconfirm buttons can be clicked again after a callback throws synchronously ([#1298](https://github.com/antdv-next/antdv-next/pull/1298))
* fix(notification, message): the countdown restarts when a notice is updated with the same `key` and `duration` ([#1307](https://github.com/antdv-next/antdv-next/pull/1307)); a hovered notice stays paused when it is updated ([#1331](https://github.com/antdv-next/antdv-next/pull/1331)); `useNotification` uses the `closeIcon` of the ConfigProvider around the context holder (#59858, [#1287](https://github.com/antdv-next/antdv-next/pull/1287))
* fix(upload): files in `change` keep `webkitRelativePath` and `lastModified` when `beforeUpload` returns `false` ([#1248](https://github.com/antdv-next/antdv-next/pull/1248)); with `maxCount` 1, files displaced from a batch no longer trigger `change` (#59925, [#1299](https://github.com/antdv-next/antdv-next/pull/1299)); thumbnails settle when reading a local GIF or SVG fails ([#1286](https://github.com/antdv-next/antdv-next/pull/1286)); MIME types in `accept` are case-insensitive ([#1331](https://github.com/antdv-next/antdv-next/pull/1331)), and an `X-Requested-With` header in any casing replaces or disables the default one ([#1347](https://github.com/antdv-next/antdv-next/pull/1347)); `UploadProps` is generic again ([#1284](https://github.com/antdv-next/antdv-next/pull/1284))
* fix(color-picker): dragging a gradient stop off the bar or past another one no longer removes or grabs the wrong stop ([#1317](https://github.com/antdv-next/antdv-next/pull/1317)); a drag in progress is cancelled when the picker becomes disabled ([#1331](https://github.com/antdv-next/antdv-next/pull/1331)); the panel slider is no longer mirrored under RTL ([#1305](https://github.com/antdv-next/antdv-next/pull/1305)); a function passed as preset `label` is rendered instead of showing its source ([#1306](https://github.com/antdv-next/antdv-next/pull/1306)); the preset colors type accepts gradients ([#1308](https://github.com/antdv-next/antdv-next/pull/1308))
* fix(input): the `separator` function of Input.OTP receives the index instead of an object ([#1319](https://github.com/antdv-next/antdv-next/pull/1319)); the refs of Input.OTP, Input.Password and Input.Search expose the members of `focus`, `blur`, `select`, `setSelectionRange` and `nativeElement` they were missing ([#1309](https://github.com/antdv-next/antdv-next/pull/1309), [#1321](https://github.com/antdv-next/antdv-next/pull/1321)); `focus` of TextArea supports options such as `cursor` ([#1320](https://github.com/antdv-next/antdv-next/pull/1320))
* fix(input-number): listeners such as `onMouseOut` no longer throw on every event ([#1339](https://github.com/antdv-next/antdv-next/pull/1339)); Shift stepping stops after the focus leaves with Shift+Tab ([#1331](https://github.com/antdv-next/antdv-next/pull/1331))
* fix(slider): change events are no longer fired twice ([#1268](https://github.com/antdv-next/antdv-next/pull/1268)); with `draggableTrack`, pressing the track no longer moves the enabled handle when the other one is disabled ([#1294](https://github.com/antdv-next/antdv-next/pull/1294)); a drag ends on `touchcancel`, and handles and tracks are placed at the start when `min` equals `max` ([#1347](https://github.com/antdv-next/antdv-next/pull/1347))
* fix(tooltip, dropdown): with `tooltip.unique`, a Tooltip no longer stays open, fails to show or is missing inside another popup ([#1318](https://github.com/antdv-next/antdv-next/pull/1318)); Escape in a nested Dropdown closes one level at a time ([#1307](https://github.com/antdv-next/antdv-next/pull/1307)); the refs of Tooltip, Popover and Popconfirm expose `forcePopupAlign` ([#1317](https://github.com/antdv-next/antdv-next/pull/1317))
* fix(steps, timeline): the Steps progress ring and `aria-valuenow` stay within 0–100 (#60134, [#1300](https://github.com/antdv-next/antdv-next/pull/1300)); custom icons are visible in the filled variant (#60183, [#1342](https://github.com/antdv-next/antdv-next/pull/1342)); Timeline ignores the class and style of ConfigProvider `steps` (#59734, [#1289](https://github.com/antdv-next/antdv-next/pull/1289)); functions passed as title or content of Steps, Timeline, Collapse, message and notification are rendered instead of showing their source ([#1317](https://github.com/antdv-next/antdv-next/pull/1317))
* fix(tree, tree-select): Shift selection in DirectoryTree works when the anchor is missing or no longer visible ([#1338](https://github.com/antdv-next/antdv-next/pull/1338)); `treeDefaultExpandAll` of TreeSelect expands nested nodes ([#1268](https://github.com/antdv-next/antdv-next/pull/1268)), and the dropdown tree styles apply with a custom `prefixCls` (#60027, [#1251](https://github.com/antdv-next/antdv-next/pull/1251)); `focus(options)` of Select and TreeSelect no longer ignores its options ([#1318](https://github.com/antdv-next/antdv-next/pull/1318))
* fix(config-provider): runtime icon reset styles are no longer injected when `theme.zeroRuntime` is enabled (#60040, [#1250](https://github.com/antdv-next/antdv-next/pull/1250)); `popupMatchSelectWidth` accepts a number, which no longer logs a Vue prop type warning (#60110, [#1263](https://github.com/antdv-next/antdv-next/pull/1263))
* fix(float-button): render functions passed as `content` and `description` are rendered instead of showing their source ([#1244](https://github.com/antdv-next/antdv-next/pull/1244)); the refs of FloatButton and BackTop return the native button or anchor element as `nativeElement` ([#1280](https://github.com/antdv-next/antdv-next/pull/1280))
* fix(transfer): under RTL, the `direction` passed to `footer`, custom list render and `filterOption`, and the order of `notFoundContent`, are no longer swapped (#60085, [#1239](https://github.com/antdv-next/antdv-next/pull/1239))
* fix(tag): Tag.CheckableTagGroup keeps the selected value when `multiple` is switched, and warns when `value` is not an array in multiple mode (#59290, [#1344](https://github.com/antdv-next/antdv-next/pull/1344))
* fix(spin): `description`, and the `icon` of Popconfirm, are shown when set to the number `0` (#59133, [#1328](https://github.com/antdv-next/antdv-next/pull/1328)); semantic class and style callbacks get `props.description` when only `tip` is set ([#1322](https://github.com/antdv-next/antdv-next/pull/1322))
* fix(statistic): `$` in `groupSeparator` is shown literally (#60198, [#1345](https://github.com/antdv-next/antdv-next/pull/1345))
* fix(grid): Row clears the previous spacing when its responsive `gutter` no longer matches any breakpoint ([#1304](https://github.com/antdv-next/antdv-next/pull/1304))
* fix(progress): each gradient segment of a stacked Circle uses its own mask ([#1331](https://github.com/antdv-next/antdv-next/pull/1331))
* fix(virtual-list): virtual lists no longer drop a pending scroll when the next wheel event is handled by a nested list or passed through at the edge ([#1347](https://github.com/antdv-next/antdv-next/pull/1347))
* fix(a11y): the Alert close button and the Collapse expand icon take their accessible names from the locale (#60104, #59132, [#1315](https://github.com/antdv-next/antdv-next/pull/1315), [#1301](https://github.com/antdv-next/antdv-next/pull/1301)); Breadcrumb separators are no longer announced by screen readers ([#1334](https://github.com/antdv-next/antdv-next/pull/1334)); `aria-activedescendant` of Select no longer points to a missing element when no option is active ([#1307](https://github.com/antdv-next/antdv-next/pull/1307)); holding Enter or Space on a Collapse panel no longer toggles it repeatedly ([#1294](https://github.com/antdv-next/antdv-next/pull/1294))
* fix(types): component `XxxEmits` types are type aliases, which fixes TS2344 errors with `skipLibCheck: false` ([#1237](https://github.com/antdv-next/antdv-next/pull/1237)). Note: code that augments them by merging `interface XxxEmits` has to use an intersection type; AutoComplete, Cascader, Checkbox, DatePicker, Radio, Rate, Select, Switch, Table, Tag, TimePicker, Tree, TreeSelect and other components export `*Ref` types, the refs of CheckboxGroup and RadioGroup expose `nativeElement`, and the ref of RadioButton exposes `focus` / `blur` / `input` ([#1282](https://github.com/antdv-next/antdv-next/pull/1282), [#1293](https://github.com/antdv-next/antdv-next/pull/1293)); the types of DatePicker `onKeydown` and TreeSelect `focus` are added ([#1317](https://github.com/antdv-next/antdv-next/pull/1317))
* fix(locale): add the clear button and OTP cell labels to 41 locales, including bn_BD (#60100, #60059, [#1242](https://github.com/antdv-next/antdv-next/pull/1242), [#1271](https://github.com/antdv-next/antdv-next/pull/1271)); correct the hi_IN copy (#60115, [#1264](https://github.com/antdv-next/antdv-next/pull/1264)) and the ms_MY Form validation and ColorPicker copy (#60114, [#1272](https://github.com/antdv-next/antdv-next/pull/1272))

**⚡ Performance**

* perf: components read props through `toRaw` in render functions and cache the ConfigProvider `prefixCls`, which makes re-renders cheaper ([#1254](https://github.com/antdv-next/antdv-next/pull/1254), [#1255](https://github.com/antdv-next/antdv-next/pull/1255), [#1256](https://github.com/antdv-next/antdv-next/pull/1256), [#1258](https://github.com/antdv-next/antdv-next/pull/1258), [#1259](https://github.com/antdv-next/antdv-next/pull/1259), [#1260](https://github.com/antdv-next/antdv-next/pull/1260))
* perf(table): skip redundant data scans for the select-all checkbox ([#1329](https://github.com/antdv-next/antdv-next/pull/1329))
* perf(transfer): looking up selected keys and removing items in bulk in `oneWay` mode are faster with large data (#59762, #60157, [#1313](https://github.com/antdv-next/antdv-next/pull/1313), [#1312](https://github.com/antdv-next/antdv-next/pull/1312))

**📖 Documentation**

* docs: correct the API docs of Flex, FloatButton, Grid, Steps, Table, Tour, Drawer, InputNumber, DatePicker, TimePicker and Masonry, and add missing default values ([#1238](https://github.com/antdv-next/antdv-next/pull/1238), [#1246](https://github.com/antdv-next/antdv-next/pull/1246), [#1261](https://github.com/antdv-next/antdv-next/pull/1261), [#1262](https://github.com/antdv-next/antdv-next/pull/1262), [#1275](https://github.com/antdv-next/antdv-next/pull/1275), [#1288](https://github.com/antdv-next/antdv-next/pull/1288), [#1297](https://github.com/antdv-next/antdv-next/pull/1297), [#1324](https://github.com/antdv-next/antdv-next/pull/1324), [#1325](https://github.com/antdv-next/antdv-next/pull/1325), [#1327](https://github.com/antdv-next/antdv-next/pull/1327), [#1341](https://github.com/antdv-next/antdv-next/pull/1341))
* docs(theme): correct the default of `hashed` and explain that a custom `cssVar.prefix` needs `hashed: true` ([#1317](https://github.com/antdv-next/antdv-next/pull/1317))

**🛠 Refactor & Maintenance**

* refactor(spin): `delay` is implemented with `setTimeout`, and the `throttle-debounce` dependency is removed (#60093, [#1247](https://github.com/antdv-next/antdv-next/pull/1247))
* refactor: remove redundant code from Button, FloatButton and Dropdown ([#1240](https://github.com/antdv-next/antdv-next/pull/1240), [#1252](https://github.com/antdv-next/antdv-next/pull/1252), [#1277](https://github.com/antdv-next/antdv-next/pull/1277))
* chore(sync): move the ant-design upstream cursor to `85c08a1a0`

**🧰 Infrastructure & Dependencies**

* chore(deps): upgrade `@v-c/*`, including `@v-c/table` to 1.3.14, `@v-c/picker` to 1.7.9, `@v-c/select` to 1.3.9, `@v-c/image` to 1.1.11 and `@v-c/trigger` to 1.1.12 ([#1245](https://github.com/antdv-next/antdv-next/pull/1245), [#1268](https://github.com/antdv-next/antdv-next/pull/1268), [#1278](https://github.com/antdv-next/antdv-next/pull/1278), [#1294](https://github.com/antdv-next/antdv-next/pull/1294), [#1307](https://github.com/antdv-next/antdv-next/pull/1307), [#1318](https://github.com/antdv-next/antdv-next/pull/1318), [#1331](https://github.com/antdv-next/antdv-next/pull/1331), [#1332](https://github.com/antdv-next/antdv-next/pull/1332), [#1347](https://github.com/antdv-next/antdv-next/pull/1347), [#1348](https://github.com/antdv-next/antdv-next/pull/1348))

## V1.8.5

Release Date: 2026-12-08

This is a patch release that mostly fixes bugs. Select supports a configurable search icon. ColorPicker preset colors are filled again, and `formatChange` fires when the format is switched in the panel. Steps emits the documented `change` event, Radio calls keyboard listeners, and the `date-picker` / `time-picker` subpath exports resolve. ConfigProvider exposes `iconPrefixCls` through the config context, which changes the icon class that component styles target under a custom prefix; check this before upgrading. It also includes fixes synced from Ant Design.

**✨ Features**

* feat(select): Select supports customizing the search icon through `showSearch.searchIcon` and ConfigProvider ([#1224](https://github.com/antdv-next/antdv-next/pull/1224))

**🐞 Fixes**

* fix(config-provider): `iconPrefixCls` is exposed through the config context, so `useConfig()` and nested ConfigProviders get the configured value instead of the default `anticon` ([#1236](https://github.com/antdv-next/antdv-next/pull/1236)). Note: component styles read the same value, so under a custom `iconPrefixCls` they now target the configured icon class instead of `.anticon`, as in Ant Design
* fix(color-picker): preset colors show their fill again instead of only the transparent checkerboard, and show a focus outline when focused with the keyboard ([#1222](https://github.com/antdv-next/antdv-next/pull/1222)); `formatChange` / `update:format` fire when the format is switched in the panel, so `v-model:format` works and the `showText` trigger text follows the selected format ([#1230](https://github.com/antdv-next/antdv-next/pull/1230))
* fix(steps): Steps emits the documented `change` event, `@change.once` listeners are called, and steps stay clickable when only a `.once` listener is bound ([#1225](https://github.com/antdv-next/antdv-next/pull/1225))
* fix(radio): `keydown` and `keypress` listeners on Radio and Radio.Button are called ([#1223](https://github.com/antdv-next/antdv-next/pull/1223))
* fix(date-picker): single-type pickers such as TimePicker and WeekPicker keep their own type when a `picker` prop is passed; a `placeholder` set to `null` falls back to the locale placeholder; the RangePicker root puts the user class before the ConfigProvider class, as in Ant Design ([#1231](https://github.com/antdv-next/antdv-next/pull/1231))
* fix(exports): `antdv-next/date-picker/generate` resolves to the built `generatePicker` files instead of failing with `ERR_MODULE_NOT_FOUND`, and `antdv-next/date-picker`, `antdv-next/time-picker`, `antdv-next/date-picker/generatePicker` and `antdv-next/date-picker/style` resolve as subpaths ([#1227](https://github.com/antdv-next/antdv-next/pull/1227))
* fix(descriptions): `classes.label` and `classes.content` set on an item take effect ([#1233](https://github.com/antdv-next/antdv-next/pull/1233))
* fix(layout): a Sider with `breakpoint="xxxl"` collapses below 1920px instead of below 1840px (#60092)
* fix(locale): improve the id_ID copy of the Table filter reset and row collapse labels and of the Form `required` and date format messages (#60084, [#1232](https://github.com/antdv-next/antdv-next/pull/1232))

**📖 Documentation**

* docs(theme): fix the duplicate `theme` declaration in the Algorithm example of the Customize Theme page (#60083, [#1228](https://github.com/antdv-next/antdv-next/pull/1228))
* docs(listy): limit the horizontal demo to `max-width: 600px` so that the horizontal scrolling is visible (#60081, [#1232](https://github.com/antdv-next/antdv-next/pull/1232))

**🛠 Refactor & Maintenance**

* chore(sync): move the ant-design upstream cursor to `cbcc26bf6`

**🧰 Infrastructure & Dependencies**

* chore(deps): upgrade `@v-c/trigger` to 1.1.9. Popups with `bottomRight`-style placements, such as Dropdown, no longer land on a half pixel when their width is fractional, which shifted and blurred the content by about 1px ([#1234](https://github.com/antdv-next/antdv-next/pull/1234))
* ci(deploy): the docs site is deployed through the 1Panel API

## V1.8.4

Release Date: 2026-12-05

This is a patch release that mostly fixes bugs. Input and TextArea support `v-model:value.lazy`, which works together with `trim`. The root elements of Select, DatePicker, Menu, Typography and other components now receive the parent's `<style scoped>` id, so scoped styles no longer fail silently. Checkbox.Group, Radio.Group, Splitter and Upload dispatch their events through emit. A multiple DatePicker now commits `change` once when the popup closes; check this before upgrading. It also includes a round of fixes synced from Ant Design, and `@antdv-next/cssinjs` 1.2.1.

**✨ Features**

* feat(input): Input and TextArea support `v-model:value.lazy`. The bound value is not updated while typing and is committed on the native `change` event; with `trim` (`v-model:value.trim.lazy`) a trailing space can be typed ([#1208](https://github.com/antdv-next/antdv-next/pull/1208))

**🐞 Fixes**

* fix(date-picker): a multiple DatePicker no longer commits on every panel click or emits `change` twice: panel clicks emit only `calendarChange`, `change` / `update:value` commit once when the popup closes, and clearing emits a single `null`, as in Ant Design ([#1215](https://github.com/antdv-next/antdv-next/pull/1215)). Note: code that relied on `change` firing on every click should listen to `calendarChange` instead
* fix(calendar, date-picker): a partial `locale` on Calendar, DatePicker, RangePicker and TimePicker is deep-merged with the ConfigProvider locale, so it no longer throws or drops the fields it does not set ([#1182](https://github.com/antdv-next/antdv-next/pull/1182)); the `info` argument of Calendar `cellRender` and `fullCellRender` is typed as `CellRenderInfo` instead of `any` ([#1184](https://github.com/antdv-next/antdv-next/pull/1184))
* fix(time-picker): `antdv-next/time-picker/locale/*` exports the TimePicker locale fragments instead of the full DatePicker locales ([#1173](https://github.com/antdv-next/antdv-next/pull/1173)). Note: the component `locale` prop still expects a full `PickerLocale`; if you passed it from these entries, import from `date-picker/locale/*` instead
* fix: the root elements of Anchor, AutoComplete, the DatePicker family, TimePicker, TimeRangePicker, FloatButtonGroup, Image, Masonry, Menu, Pagination, Select, Splitter and TreeSelect keep the parent scoped CSS id ([#1187](https://github.com/antdv-next/antdv-next/pull/1187)); the same fix applies to Typography Text, Paragraph, Title and Link, while the built-in ellipsis Tooltip case still needs `:deep()` ([#1175](https://github.com/antdv-next/antdv-next/pull/1175))
* fix(checkbox, radio): Checkbox.Group and Radio.Group dispatch `update:value` through emit, so `@update:value.once` works and using `v-model:value` together with `@update:value` no longer logs an `Invalid prop` warning ([#1194](https://github.com/antdv-next/antdv-next/pull/1194))
* fix(splitter): `resizeStart`, `resize`, `resizeEnd`, `collapse`, `update:collapse` and `draggerDoubleClick` are dispatched through emit, fixing the `.once` modifier and the warning when `v-model:collapse` and `@update:collapse` are used together ([#1199](https://github.com/antdv-next/antdv-next/pull/1199))
* fix(upload): `preview` and `download` are dispatched through emit; a `preview` listener bound after the first render also turns the file name into a clickable preview entry ([#1206](https://github.com/antdv-next/antdv-next/pull/1206))
* fix(checkbox): `keydown` and `keypress` listeners are called ([#1217](https://github.com/antdv-next/antdv-next/pull/1217)); Checkbox.Group no longer leaves stale options when a number and a string option value have the same text, such as `1` and `'1'` (#60018)
* fix(select): with only `defaultValue` set, Select stays uncontrolled, so selecting and clearing update it ([#1193](https://github.com/antdv-next/antdv-next/pull/1193))
* fix(cascader): `showSearch.searchIcon` and ConfigProvider `cascader.searchIcon` take effect ([#1216](https://github.com/antdv-next/antdv-next/pull/1216))
* fix(input): Input.Group renders again and is aligned with Ant Design: it gains a `compact` prop, and `size` applies to the group only instead of resizing the grouped controls ([#1176](https://github.com/antdv-next/antdv-next/pull/1176))
* fix(tree): on first mount, DirectoryTree uses the controlled `expandedKeys` and `autoExpandParent` instead of overriding them with `defaultExpandAll` ([#1167](https://github.com/antdv-next/antdv-next/pull/1167))
* fix(form): when the control inside Form.Item has its own `id`, the label `for` points to it, and `htmlFor` set to `null` removes the association (#59991); an explicit `status=""` on a data entry component overrides the Form.Item validation status (#60001)
* fix(transfer): inside a `Checkbox.Group`, the item and select-all checkboxes are no longer taken over by the outer group (#59971)
* fix(badge): digits scroll in the right direction when the count changes again right after an update that left the digit unchanged (#59931)
* fix(card): the ref exposes the root element as `nativeElement`, and the `CardRef` type is exported ([#1188](https://github.com/antdv-next/antdv-next/pull/1188))
* fix(float-button): the BackTop progress ring no longer becomes thinner on hover (#60058); scrolling a custom target window such as an iframe keeps its horizontal offset, which also fixes Anchor (#59482)
* fix(tour): the left and right placement selectors are generated correctly with hashing and in extracted static CSS (#60026)
* fix(listy): native attributes such as `data-*` reach the root element (#60057); the inline `style` takes precedence over `styles.root` ([#1220](https://github.com/antdv-next/antdv-next/pull/1220))
* fix(cssinjs): a deprecated component token set to a falsy value such as `0`, `''` or `false` is mapped to its replacement token instead of being ignored (ant-design/cssinjs-util#40, [#1210](https://github.com/antdv-next/antdv-next/pull/1210)), shipped in `@antdv-next/cssinjs` 1.2.1
* fix(locale): add the missing clear button and OTP cell labels to ko_KR and pt_BR (#59978, #60002); fix the word order and particles of the ko_KR form validation messages (#59982), and typos in the pt_BR Transfer and form validation messages (#60002)

**📖 Documentation**

* docs(upload): explain how to get the original file behind an `UploadFile` (#60016)
* docs(layout): document that Sider `collapsedWidth` accepts string values (#60029)
* docs(card): correct the CardGrid `hoverable` default to `true` ([#1202](https://github.com/antdv-next/antdv-next/pull/1202)), and align the `size` and `type` rows with Ant Design ([#1212](https://github.com/antdv-next/antdv-next/pull/1212))
* docs(calendar): expand type aliases such as `CalendarMode`, `SelectInfo` and `HeaderRender` in the API tables, and spell out the shape of `info` ([#1184](https://github.com/antdv-next/antdv-next/pull/1184))

**🛠 Refactor & Maintenance**

* perf(theme): the dark algorithm reuses the preset dark palettes for preset colors instead of generating them again (#59979)
* chore(sync): move the ant-design upstream cursor to `5430a0979` and the cssinjs-util cursor to `8943410`

**🧰 Infrastructure & Dependencies**

* chore(deps): upgrade `@v-c/*`. Among them, `@v-c/select` 1.3.5 defaults the search input `autocomplete` to `off`, starts ↑ navigation at the last option when none is active, and renders zero-valued option labels; `@v-c/tree` 1.2.7 applies `defaultExpandAll` / `defaultExpandedKeys` on first mount when nodes are written as `<TreeNode>` children; `@v-c/tabs` 1.4.6 no longer animates the ink bar on mount and lets the size in `styles.indicator` win over the computed one; in `@v-c/steps` 1.0.7, Enter / Space on focusable content inside a step no longer switches steps; `@v-c/pagination` 1.3.3 adds the `tg_TJ` locale; `@v-c/input-number` 1.2.2 no longer emits `step` when `readOnly` or `disabled`; `@v-c/util` 1.4.4 and `@v-c/trigger` 1.1.8 share their contexts even when the packages are installed twice, so Drawer no longer steals focus from inputs in a popup and clicks in a nested popup are no longer treated as outside clicks; `@v-c/util` 1.4.3, `@v-c/resize-observer` 1.1.5 and `@v-c/image` 1.1.6 support the scoped id fix above; `@v-c/input` 1.3.3 and `@v-c/textarea` 1.2.2 support the `lazy` modifier; `@v-c/cascader` 1.1.8 corrects the `PanelProps` type constraint; `@v-c/listy` 1.2.2 forwards native attributes to the root element
* chore(deps): depend on `@antdv-next/cssinjs` 1.2.1

## V1.8.3

Release Date: 2026-11-24

This is a patch release that mostly fixes bugs. Form's `FormInstance` is now generic, so field names and return values can be typed from the model; `getFieldsValue` can filter by field meta, and `setFieldsValue` deep-merges nested objects. `Select.Option` children and the AutoComplete `dataSource` render their options again. Upload, Transfer and DirectoryTree no longer drift away from their controlled state. The root entry exports a set of types commonly used when migrating from antd. It also includes a round of fixes synced from Ant Design, and upgrades every `@v-c/*` package.

**✨ Features**

* feat(form): `getFieldsValue` accepts `getFieldsValue(nameList, filterFunc)` and `getFieldsValue({ filter })` to filter by field meta ([#1128](https://github.com/antdv-next/antdv-next/pull/1128)). Note that a parent path in `nameList` now returns only the registered fields below it, as in Ant Design; `getFieldsValue(true)` still returns the whole store, unregistered fields included
* feat(slider): add `startPoint` to set where the highlighted track starts in single mode (#59877)

**🐞 Fixes**

* fix(form): `setFieldsValue` deep-merges nested objects and no longer drops the sibling fields it was not given ([#1106](https://github.com/antdv-next/antdv-next/pull/1106)); `FormInstance` is generic, so `useForm`, `model`, `name`, `getFieldsValue()` and `validateFields()` carry the model type, and untyped usage keeps the previous types ([#1126](https://github.com/antdv-next/antdv-next/pull/1126))
* fix(select, auto-complete): `Select.Option` children and the AutoComplete `dataSource` render their options again ([#1105](https://github.com/antdv-next/antdv-next/pull/1105))
* fix(upload): with a controlled `fileList`, `onProgress` / `onSuccess` / `onError` called synchronously or in a microtask from `customRequest` are no longer dropped, so files no longer get stuck uploading ([#1155](https://github.com/antdv-next/antdv-next/pull/1155)); warn in development when `linkProps` is not a valid JSON string (#59323)
* fix(transfer): a controlled `selectedKeys` keeps its selection when `dataSource` is briefly cleared or filtered and then restored ([#1137](https://github.com/antdv-next/antdv-next/pull/1137))
* fix(tree): with a controlled `selectedKeys`, DirectoryTree keeps its selection unless the parent updates it ([#1146](https://github.com/antdv-next/antdv-next/pull/1146))
* fix(config-provider): mounted popups and Anchor use the new callback after `getPopupContainer` or `getTargetContainer` is replaced ([#1123](https://github.com/antdv-next/antdv-next/pull/1123)); in the message, notification and `Modal.confirm` static methods, a ConfigProvider returned by `holderRender` takes precedence over the global config ([#1111](https://github.com/antdv-next/antdv-next/pull/1111))
* fix(modal): `update()` / `destroy()` called right after `confirm()` from `Modal.useModal()` take effect ([#1124](https://github.com/antdv-next/antdv-next/pull/1124))
* fix(modal, drawer): no render error when `closable.closeIcon` is `null`; Modal keeps a close button without an icon and Drawer shows no close button ([#1107](https://github.com/antdv-next/antdv-next/pull/1107))
* fix(message): the promise of a static message closed before its holder mounts now resolves (#59942)
* fix(table): headers stay aligned with the body when a fixed header scrolls horizontally (#59963); a custom `filterSearch` receives the raw input instead of a trimmed, lowercased one (#59735); `defaultSortOrder` works on grouping columns (#59611)
* fix(menu): a render function passed to `expandIcon` is rendered instead of showing its source as text ([#1110](https://github.com/antdv-next/antdv-next/pull/1110))
* fix(layout): Header, Content and Footer accept `rootClass` (#59697); with a custom `prefixCls` they keep the suffixed classes such as `-header` (#59935)
* fix(typography): text that is not truncated no longer shows the ellipsis tooltip when the browser is zoomed (#59661); with both `icon` and `text` in `editable.triggerType`, clicking the edit icon calls `onStart` once (#59629)
* fix(button): layout changes, such as the loading icon appearing or the size changing, are no longer animated (#59886)
* fix(tabs): dragging card tabs to reorder them no longer lags (#59854)
* fix(input-number): with `mode="spinner"`, `prefix` and `suffix` keep their spacing from the step buttons (#59572)
* fix(segmented): option icons are centered on the label at any icon size ([#1115](https://github.com/antdv-next/antdv-next/pull/1115))
* fix(checkbox): keep the `indeterminate` state after a click, so the native input matches the styling (#59859)
* fix(color-picker): deleting gradient stops keeps at least two, so the gradient stays valid (#59837)
* fix(calendar): boundary dates of a `validRange` with a time of day can be selected (#59947)
* fix(mentions): recognize mentions at the start of a line (#59948)
* fix(steps): an `items[].icon` of `0` is displayed (#59977)
* fix(watermark): font size and weight still apply when `font.fontStyle` is `none` (#59855)
* fix(statistic): the `change` event of `StatisticTimer` is typed as `number` (#59903)
* fix(badge): the ref exposes the root element as `nativeElement`, and the `BadgeRef` type is exported ([#1116](https://github.com/antdv-next/antdv-next/pull/1116)). Note that `badgeRef` is no longer exposed; use `ref.nativeElement` instead
* fix(types): export `Breakpoint`, `SiderProps`, `MenuTheme`, `MessageArgsProps`, `ModalFuncProps`, `ModalLocale`, `NotificationArgsProps`, `MappingAlgorithm`, `WatermarkContent`, `WatermarkFont` and `WatermarkText` ([#1164](https://github.com/antdv-next/antdv-next/pull/1164)), and `BorderBeamItem` ([#1117](https://github.com/antdv-next/antdv-next/pull/1117)) from the root entry

**📖 Documentation**

* docs(blog): introduce the mobile component library `@antdv-next/mobile` ([#1104](https://github.com/antdv-next/antdv-next/pull/1104))
* docs(table): add a demo that selects a row by clicking it ([#1109](https://github.com/antdv-next/antdv-next/pull/1109))
* docs(button): document the `icon` prop, and that `color` defaults to `primary` when `variant="solid"` ([#1129](https://github.com/antdv-next/antdv-next/pull/1129))
* docs(avatar): document the `default` slot and align the AvatarGroup API with Ant Design ([#1108](https://github.com/antdv-next/antdv-next/pull/1108))
* docs(tree): clarify how `height` relates to virtual scrolling (#59937)
* docs: fix internal links in the Chinese docs that carried a `-cn` suffix or a trailing slash and led to a 404 ([#1125](https://github.com/antdv-next/antdv-next/pull/1125))

**🛠 Refactor & Maintenance**

* perf(tree): avoid repeated scans during DirectoryTree range selection (#59944)
* perf(descriptions): skip redundant filtering before calculating rows (#59893)
* refactor: remove the unused pagination callback info in Table (#59900), the redundant span check in MenuItem (#59820), the unused image circle styles in Skeleton (#59672), the redundant tooltip raf cancellation in Slider (#59914) and the redundant measurement status in Affix (#59796)
* chore(sync): advance ant-design upstream tracking to `844a147e7`

**🧰 Infrastructure & Dependencies**

* chore(deps): upgrade every `@v-c/*` package, fixing type imports under `node16` / `nodenext` module resolution. Among them, `@v-c/picker` 1.7.3 parses dayjs values with a UTC offset; `@v-c/color-picker` 1.1.0 improves keyboard and screen reader support; `@v-c/tabs` 1.4.5 refreshes the panel content when `items` are replaced with the same keys; `@v-c/input` 1.3.2, `@v-c/menu` 1.4.9 and `@v-c/tour` 1.1.7 render zero values such as `0`; touch dragging in `@v-c/image` 1.1.5, `@v-c/slider` 1.1.7 and `@v-c/virtual-list` 1.1.8 no longer scrolls the page; `@v-c/tree` 1.2.6 restores the controlled-key guards, so together with the DirectoryTree fix a controlled `selectedKeys` is no longer rewritten by the component
* ci: add a `vue-tsc` type check ([#1127](https://github.com/antdv-next/antdv-next/pull/1127))

## V1.8.2

Release Date: 2026-11-16

This is a patch release that mostly fixes bugs. ConfigProvider gains an `affix` entry, and several component configs that were declared but never applied (`qrcode`, `borderBeam`, the Watermark `class` / `style`, the Upload `accept`) now take effect. Anchor and Table respect the system "reduce motion" preference when they scroll. It also includes a round of fixes synced from Ant Design, and `@antdv-next/cssinjs` 1.2.0.

**✨ Features**

* feat(config-provider): add the `affix` config for a global `class` and `style` on Affix ([#1098](https://github.com/antdv-next/antdv-next/pull/1098))

**🐞 Fixes**

* fix(config-provider): the `qrcode` and `borderBeam` configs are applied ([#1102](https://github.com/antdv-next/antdv-next/pull/1102))
* fix(watermark): consume `class` and `style` from the ConfigProvider `watermark` config ([#1090](https://github.com/antdv-next/antdv-next/pull/1090)); `remove` is declared as an emit instead of an `onRemove` prop, and listeners bound dynamically are called too ([#1092](https://github.com/antdv-next/antdv-next/pull/1092))
* fix(upload): consume `accept` from the ConfigProvider `upload` config ([#1086](https://github.com/antdv-next/antdv-next/pull/1086)); a custom action icon's `onClick` no longer fires twice ([#1089](https://github.com/antdv-next/antdv-next/pull/1089))
* fix(anchor): jump to the target without the scroll animation when the user prefers reduced motion ([#1101](https://github.com/antdv-next/antdv-next/pull/1101))
* fix(table): scrolling back to the first row after paging, sorting or filtering skips the animation when the user prefers reduced motion (#59864); active sorters are refreshed when `columns` change (#59763)
* fix(card): a Button with `href` inside `actions` keeps its icon spacing and button look instead of being styled as a plain link (#59726)
* fix(date-picker, time-picker): time panel cells are centered and no longer clipped beside the scrollbar ([#1087](https://github.com/antdv-next/antdv-next/pull/1087)); `styles.popup.item` can override their text alignment (#59828)
* fix(alert): hide the close button when `closable` is `null` ([#1099](https://github.com/antdv-next/antdv-next/pull/1099)); the `filled` variant has no border ([#1100](https://github.com/antdv-next/antdv-next/pull/1100))
* fix(affix): rebind the scroll listeners when the resolved `target` changes ([#1097](https://github.com/antdv-next/antdv-next/pull/1097))
* fix(z-index): recalculate the z-index when a custom `zIndex` is removed ([#1096](https://github.com/antdv-next/antdv-next/pull/1096))
* fix(modal): stop the theme watcher when a `Modal.confirm` created by the static method is destroyed, and refresh an open confirm when the theme changes ([#1093](https://github.com/antdv-next/antdv-next/pull/1093))
* fix(notification): a changed global config is applied to the holder that is already mounted ([#1095](https://github.com/antdv-next/antdv-next/pull/1095))
* fix(image): merge the preview slots without mutating the computed config ([#1091](https://github.com/antdv-next/antdv-next/pull/1091))
* fix(typography): pass `id` through to the root element ([#1082](https://github.com/antdv-next/antdv-next/pull/1082)); a canceled edit is no longer saved on blur
* fix(empty): the user `class` is no longer duplicated on the root element ([#1103](https://github.com/antdv-next/antdv-next/pull/1103))
* fix(tag): forward the `role` attribute to the CheckableTagGroup root ([#1088](https://github.com/antdv-next/antdv-next/pull/1088))
* fix(breadcrumb): correct the RTL class name ([#1083](https://github.com/antdv-next/antdv-next/pull/1083))
* fix(locale): complete and polish the Indonesian (id_ID) translations (#59807); correct the Uzbek (uz_UZ) translations (#59876)

**📖 Documentation**

* docs(listy): clarify that `classes` and `styles` accept callbacks (#59814)
* docs(tag): correct the `closeIcon` slot description ([#1088](https://github.com/antdv-next/antdv-next/pull/1088))
* docs(site): add the mobile docs entry to the header and footer
* docs(card): the button alignment debug demo covers a Button with `href` inside `actions` (#59726)

**🛠 Refactor & Maintenance**

* refactor(form): remove the unreachable debounce branch from the form item validation status (#59832)
* refactor(watermark): remove the unused animation frame ref (#59797)
* test(input): cover Input.OTP during IME composition (#58762)
* chore(sync): advance ant-design upstream tracking to `608df2cf27` and cssinjs upstream tracking to `2f3ff72`

**🧰 Infrastructure & Dependencies**

* chore(deps): upgrade `@antdv-next/cssinjs` 1.2.0, where `useCSSVarRegister` accepts `preserve` to keep the original value of selected keys instead of turning them into CSS variables; `@v-c/menu` 1.4.7, which aligns the disabled submenu behavior with `@rc-component/menu` 1.6.2 (#59826); `@v-c/util` 1.4.1, `@v-c/color-picker` 1.0.9 and `@v-c/checkbox` 1.0.3
* ci: `@antdv-next/cssinjs` is set up for npm trusted publishing; 1.2.0 is its first version published automatically by the Release workflow, with provenance
* ci(deploy): fix the docs site deployment being cancelled during a release. The test run started by a version tag no longer cancels the deployment in progress for `main`, and only a push to `main` triggers a deployment

## V1.8.1

Release Date: 2026-11-06

This is a patch release. The Today / Now and OK buttons in the DatePicker / TimePicker footer are now native buttons: they can be focused with the keyboard, and clicking them inside a form no longer submits it. The new `components.nowButton` and `components.okButton` customize each of them. It also fixes the Table expand-all icon not lining up with the row expand icons in the small and medium sizes, and upgrades a batch of `@v-c/*` packages that improve keyboard and accessibility behavior in Menu, Collapse and Table. Starting with this version, antdv-next is published automatically by GitHub Actions through npm trusted publishing, with provenance.

**✨ Features**

* feat(date-picker, time-picker): the Today / Now and OK footer buttons are native `type="button"` buttons that can be focused with the keyboard and no longer submit a surrounding form; the Today button is `disabled` when today cannot be selected. Add `components.nowButton` and `components.okButton`; `components.button` is deprecated and only kept as a fallback for `okButton`, which takes precedence when both are set (#59778). Note that the footer DOM changes: `ul.ant-picker-ranges > li` becomes `div.ant-picker-ranges` with the buttons directly inside, `.ant-picker-now-btn` is gone, and `.ant-picker-now` / `.ant-picker-ok` are on the buttons themselves. Projects that restyle the footer need to update their selectors

**🐞 Fixes**

* fix(table): the header expand-all icon lines up with the row expand icons in the small and medium sizes (#59795)

**📖 Documentation**

* docs(date-picker, time-picker): add a Components section covering `nowButton`, `okButton` and which props a custom button should pass through
* fix(site): the border no longer flashes when the search box on the component overview page becomes affixed ([#1081](https://github.com/antdv-next/antdv-next/pull/1081))

**🧰 Infrastructure & Dependencies**

* chore(deps): upgrade `@v-c/picker` 1.7.0 (the footer change above); `@v-c/menu` 1.4.6, where Escape on the menu root closes every open submenu outside inline mode, and Escape inside a submenu no longer bubbles to outer handlers; `@v-c/collapse` 1.0.3, where the Space key toggles a panel header, an expanded header points at its content with `aria-controls`, and keyboard events from interactive elements inside the header no longer toggle the panel; `@v-c/table` 1.3.7, where the hidden row used to measure column widths is invisible and `inert`, so its controls stay out of the tab order; `@v-c/virtual-list` 1.1.5, which resets the touch state when a touch is interrupted (`touchcancel`)
* ci: add a Release workflow; pushing a version tag publishes antdv-next and @antdv-next/cssinjs from GitHub Actions through npm trusted publishing

## V1.8.0

Release Date: 2026-11-05

This release advances ant-design upstream tracking to 6.7.0 (`550d75dbb3`) and adds a batch of ConfigProvider-level settings: Timeline, Steps, Divider, Alert, Tag and Button can set `variant` globally, AutoComplete, Cascader and TreeSelect can set `allowClear` globally, and Select can set `autoComplete` globally. Select-like components and DatePicker / TimePicker gain a `suffix` prop and slot, and `allowClear` options are unified across the selection and date components. Form's `labelAlign` accepts the logical values `start` / `end`, and Form now implements `preserve` and `clearOnDestroy`. Space supports `align="stretch"`, Listy supports `scrollWidth`, Pagination's `change` event provides `recommendPage`, and ColorPicker adds a `popup.container` semantic part. It also fixes a group of issues in Tour, Tooltip, Tag, Timeline, Tabs, TreeSelect and others, and makes vue-tsc pass for both antdv-next and the docs site.

**✨ Features**

* feat(config-provider): Timeline, Steps, Divider, Alert, Tag and Button can configure `variant` through ConfigProvider; `useVariant` supports per-component allowed values and defaults (#59576, #59577, #59578, #59587, #59588, #59589, #59581)
* feat(select, cascader, tree-select, auto-complete): add a `suffix` prop and `#suffix` slot; the slot receives the open / search state. `suffixIcon` is deprecated but still works, and ConfigProvider `suffix` / `suffixIcon` are read (#59185)
* feat(date-picker, time-picker): DatePicker, RangePicker and TimePicker add a `suffix` prop and slot, and `suffixIcon` is deprecated; RangePicker now reads `suffix` / `suffixIcon` from ConfigProvider; `suffix` set to `false` / `null` no longer renders an empty suffix wrapper (#59240)
* feat(select, cascader, tree-select, date-picker, time-picker): `allowClear` is merged field by field with the ConfigProvider config and supports `disabled`, `label` and `tabIndex` (#59566, #59567)
* feat(auto-complete, cascader, tree-select): support configuring `allowClear` through ConfigProvider, which gains an `autoComplete` component config (#59591, #59592, #59593)
* feat(select): support configuring `autoComplete` through ConfigProvider (#59632)
* feat(form): `labelAlign` accepts `start` / `end`; `left` / `right` are deprecated and warn (#59760); implement `preserve` and `clearOnDestroy`, and with `preserve={false}` a removed field's value is also deleted from `model` ([#1078](https://github.com/antdv-next/antdv-next/pull/1078))
* feat(color-picker): add `popup.container` to `classes` / `styles`; the deprecated `styles.popupOverlayInner` is now read from the merged styles, so it works from ConfigProvider and in function form too (#59743)
* feat(pagination): when pageSize changes, the `change` event receives `{ recommendPage }` as its third argument, and Table pagination forwards it; export the `PaginationOnChangeInfo` type (#58604)
* feat(space): `align` supports `stretch` (#59005)
* feat(listy): support horizontal scrolling with `scrollWidth` (#59197); a `rowKey` function receives `index` (#59347)
* feat(tree): in non-checkable mode, `selectable={false}` nodes share the disabled style (#58906); Tree and DirectoryTree are generic over the data node type (`TreeConstructor` / `DirectoryTreeConstructor`)
* feat(input): each Input.OTP cell gets a localized accessible name (`locale.Input.otpCell`), and `aria-invalid` is set on the cells instead of the container (#59722)
* feat(time-picker): emit `clear` when the clear icon is clicked (#58403, [#1063](https://github.com/antdv-next/antdv-next/pull/1063))
* feat(locale): add the clear button text to fr_FR, de_DE and it_IT (#59723); hy_AM and sq_AL use the Pagination locales shipped by `@v-c/pagination` (#59500)

**🐞 Fixes**

* fix(select): the default arrow, loading and search icons get `aria-hidden` (#59709); `showArrow` was overwritten internally and had no effect, and is now computed as `showArrow ?? suffix !== null`; Cascader's ConfigProvider `suffixIcon` replaces only the default down arrow and no longer the loading and search icons, matching upstream
* fix(select, tree-select): declare `on*` listeners as emits, so `mouseenter` / `mouseleave` reach the native events and the `search` event is declared ([#1080](https://github.com/antdv-next/antdv-next/pull/1080)); TreeSelect declares the `clear` event ([#1079](https://github.com/antdv-next/antdv-next/pull/1079)); TreeSelect reads the popup `zIndex` from `styles.popup.root` instead of `styles.root` ([#1074](https://github.com/antdv-next/antdv-next/pull/1074))
* fix(button): keep `tabIndex` when `href` is set, and use `-1` when disabled (#59732)
* fix(statistic): expand exponential notation of very large or very small numbers before formatting (#59693)
* fix(pagination): restore the disabled styles of custom links (#59780)
* fix(splitter): finish the drag when a touch drag is cancelled (`touchcancel`) (#59712)
* fix(form): edited `noStyle` items keep the parent's validation status (#59708)
* fix(theme): `getDesignToken` supports an empty `algorithm` array (#59695)
* fix(input): the password visibility toggle has an accessible name ([#1077](https://github.com/antdv-next/antdv-next/pull/1077)); Input.OTP cells update when `status`, `disabled` or `aria-*` change
* fix(tour): `update:open` fires only once when finish is clicked ([#1070](https://github.com/antdv-next/antdv-next/pull/1070)); the title, `description` and `cover` areas are not rendered for empty strings or `false` ([#1069](https://github.com/antdv-next/antdv-next/pull/1069))
* fix(tooltip, tag): render every child of the default slot instead of only the first ([#1065](https://github.com/antdv-next/antdv-next/pull/1065), [#1059](https://github.com/antdv-next/antdv-next/pull/1059))
* fix(popover, tooltip): stop text shifting after the open motion on Windows ([#1062](https://github.com/antdv-next/antdv-next/pull/1062))
* fix(timeline): `mode`, `reverse`, `pending` and `pendingDot` no longer leak into root DOM attributes ([#1064](https://github.com/antdv-next/antdv-next/pull/1064))
* fix(tabs): read `indicator`, `indicatorSize`, `icons` and `more` from ConfigProvider ([#1058](https://github.com/antdv-next/antdv-next/pull/1058))
* fix(drawer): keep `aria-labelledby` when the title comes from a slot ([#1071](https://github.com/antdv-next/antdv-next/pull/1071))
* fix(tree): add the `switcher-line-custom-icon` class to the result of a function-form `showLeafIcon` ([#1073](https://github.com/antdv-next/antdv-next/pull/1073))
* fix(menu): render the first letter as a fallback icon when collapsed and the item has no icon ([#1076](https://github.com/antdv-next/antdv-next/pull/1076))
* fix(checkbox): emit `focus` when the native input gains focus ([#1060](https://github.com/antdv-next/antdv-next/pull/1060))
* fix(message): prevent the message stack from flickering in Safari ([#1061](https://github.com/antdv-next/antdv-next/pull/1061))
* fix(locale): ne_NP uses its own Pagination locale instead of falling back to en_US (#59499); improve the cs_CZ translations (#59787)
* fix(types): vue-tsc now passes for the antdv-next source and the docs site, closing typing gaps in TimePicker (Dayjs values), Calendar (generic slots), Listy (Key-typed `ListyRef`), Cascader (the `clear` semantic part) and others, and fixing several demos the typecheck showed were broken at runtime

**⚡ Performance**

* perf(table): tree data filtering no longer re-filters descendants repeatedly (#59719)

**📖 Documentation**

* docs(tag): document the `closable` configuration and make the basic demo closable (#59720)
* docs(dropdown): remove an outdated note from the `openChange` event (#59747)
* docs(input-number): add the `clear` part to the semantic demo (#59251)
* docs(auto-complete): fix the popup styles of the category search demo (#59767)
* docs(tour): add the `keyboard` prop to the API tables ([#1068](https://github.com/antdv-next/antdv-next/pull/1068))
* docs: remove leftover `update:value` rows from the event tables ([#1067](https://github.com/antdv-next/antdv-next/pull/1067))

**🛠 Refactor & Maintenance**

* refactor(form): remove the obsolete IE style fallback (`fallbackCmp`), so each form item renders one fewer comment node (#59510)
* refactor(style): remove unused styles from Space (#59766) and QRCode (#59716), and unused constants from Watermark (#59407)
* chore(sync): advance ant-design upstream tracking to 6.7.0 (`550d75dbb3`)

## V1.7.1

Release Date: 2026-10-27

This release advances ant-design upstream tracking to master after 6.6.8 (`912d4066db`) and is mostly bug fixes. Splitter can set `destroyOnHidden` once at the top level. A group of fixes stops unmounted components from staying referenced and never being collected (module-level shared vnodes, watcher cleanups on unmount, DOM held by FormItem). It also fixes FormItem field registration after a rename, Steps rendering clickable semantics without a `change` binding, the Statistic `#formatter` slot being ignored, and more. A batch of `@v-c/*` packages is upgraded: `allowClear` is unified across the input components, and Pagination moves its interaction semantics onto the inner controls.

**✨ Features**

* feat(splitter): support a top-level `destroyOnHidden` that applies to every panel and can be overridden per panel ([#1046](https://github.com/antdv-next/antdv-next/pull/1046))

**🐞 Fixes**

* fix(empty, popconfirm, float-button, cascader, qrcode): module-level built-in image / icon vnodes, and vnodes passed in through props, slots or ConfigProvider, kept the component instance they were first mounted in, so it was never collected after unmounting; they are now cloned at render time ([#1056](https://github.com/antdv-next/antdv-next/pull/1056))
* fix(anchor, checkbox, form, grid, affix): watcher cleanups on unmount no longer read reactive state, so unmounting a child no longer re-renders the parent and the parent no longer holds the unmounted component's computeds. This covers Anchor, CheckboxGroup, Form, Affix, and the components using `useBreakpoint`: Row, Table, Avatar, Pagination, Descriptions, Steps, Masonry and FormItem
* fix(form): FormItem releases detached DOM after unmounting ([#1040](https://github.com/antdv-next/antdv-next/pull/1040)); FormItem re-registers its field when `name` changes, so in dynamic lists a newly added item no longer overwrites a renamed one and `validateFields` / `resetFields` no longer skip fields; a trailing `|` in a string label is kept (#59599)
* fix(steps): steps no longer render clickable semantics such as `role="button"` and `tabindex` when neither `change` nor `v-model:current` is bound, and the wave effect is back when only `v-model:current` is bound ([#1057](https://github.com/antdv-next/antdv-next/pull/1057)); props no longer leak into root DOM attributes ([#1054](https://github.com/antdv-next/antdv-next/pull/1054)); the error step icon renders `CloseOutlined` ([#1049](https://github.com/antdv-next/antdv-next/pull/1049))
* fix(statistic): implement the documented `#formatter` slot with a `{ value }` scope; it takes precedence over the `formatter` prop and works for Statistic.Timer too ([#1047](https://github.com/antdv-next/antdv-next/pull/1047))
* fix(modal): restore the confirm content typography styles ([#1051](https://github.com/antdv-next/antdv-next/pull/1051)); the internal panel (PurePanel) called the `#footer` slot without `originNode` / `extra`, which threw when destructured
* fix(table): a dynamically registered `expandedRowRender` slot did not render the expand column ([#1048](https://github.com/antdv-next/antdv-next/pull/1048))
* fix(switch): expose `nativeElement`, `focus` and `blur` through the ref ([#1055](https://github.com/antdv-next/antdv-next/pull/1055))
* fix(slider): `blur` fires exactly once in range mode ([#1037](https://github.com/antdv-next/antdv-next/pull/1037)); support rendering the `mark` slot ([#1041](https://github.com/antdv-next/antdv-next/pull/1041))
* fix(spin): semantic classes / styles apply to a custom indicator ([#1043](https://github.com/antdv-next/antdv-next/pull/1043))
* fix(space): the separator class is derived from `prefixCls`, matching upstream ([#1042](https://github.com/antdv-next/antdv-next/pull/1042))
* fix(listy): the virtual scrollbar background uses `colorSplit` ([#1053](https://github.com/antdv-next/antdv-next/pull/1053))
* fix(message): the message list content no longer captures pointer events ([#1045](https://github.com/antdv-next/antdv-next/pull/1045))
* fix(upload): ignore the query and hash of a URL when detecting thumbnails (#59649); the preview promise settles and resources are cleaned up when an image fails to decode (#59583)
* fix(pagination): keep the pagination unselectable (#59638); preserve focus styles on the inner controls (#59573)
* fix(progress): `aria-valuenow` uses `percent` instead of the success percent (#59634); the line progress respects a string `width` (#59597)
* fix(card): reset the margins of Typography titles in the card title (#59613)
* fix(color-picker): restore the format selector font size and spacing (#59610)

**📖 Documentation**

* docs(config-provider): the wave demo uses `HappyProvider` from happy-work-theme ([#1052](https://github.com/antdv-next/antdv-next/pull/1052))
* docs(spin): add `section` / `description` / `container` to the semantic demo ([#1044](https://github.com/antdv-next/antdv-next/pull/1044))
* docs: fix typos in the FAQ (#59656); bump the CDN example to 1.7.0; replace the site's Qixi easter egg with a 1024 Programmer's Day egg (`/1024`)

**🧰 Infrastructure & Dependencies**

* chore(deps): upgrade `@v-c/util` 1.4.0, `input` 1.3.0, `textarea` 1.2.0, `input-number` 1.2.0, `select` 1.3.0, `picker` 1.6.0 and `mentions` 1.3.0, which unify the `allowClear` config (`allowClear.disabled: true` no longer renders a clear button at all); `@v-c/pagination` 1.3.0 moves the interaction semantics of page items and the prev / next buttons from the `li` onto the inner control
* chore(deps): upgrade `@v-c/menu` 1.4.4, `tabs` 1.4.3, `tour` 1.1.3, `slick` 1.0.3 and `color-picker` 1.0.8 (unmount cleanup fixes: unmounting Menu or ColorPicker no longer re-renders the parent, and Tour no longer leaves window listeners behind), plus `virtual-list` 1.1.4, `progress` 1.1.0, `upload` 1.1.1, `switch` 1.0.2, `image` 1.1.3 and `table` 1.3.5
* refactor(style): remove obsolete selectors and styles from Tabs (#59662), Tooltip (#59644), Notification (#59645), Dropdown (#59605) and Input (#59604); Anchor drops the unused `anchorBallSize` component token (#59389)
* chore(sync): advance ant-design upstream tracking to master after 6.6.8 (`912d4066db`)

## V1.7.0

Release Date: 2026-10-17

This release advances ant-design upstream tracking to `6931029095` (after 6.6.5, including part of the 6.7 fixes) and adds a batch of new capabilities: Table can expand every row on the current page at once, Typography gains a `shimmer` effect, BorderBeam can configure each beam through `items`, Listy supports `rowHoverable`, the Menu tooltip for inline-collapsed items is configurable, and RadioGroup / CheckboxGroup / Dropdown get their missing semantic DOM nodes. `allowClear` on the input components now merges field by field with the ConfigProvider config, and the clear buttons of Select, Cascader and TreeSelect get localized accessible names. It also fixes DatePicker not forwarding `autoComplete`, Alert mouse events never firing, Pagination defaulting to Chinese text, the Popover preset color background, numeric `0` content not rendering in several components, and more, and upgrades `@v-c/picker`, `input`, `pagination`, `notification`, `slider`, `qrcode` and `virtual-list`. Because the Alert component token is renamed and the deprecated Slider `afterChange` is removed, this is a minor release.

> ⚠️ This release contains breaking changes — see the **Breaking Changes** section below.

**✨ Features**

* feat(table): expand every row on the current page via `expandable.showExpandAll` / `onExpandAll`; `components.ExpandIcon` customizes both the row and the expand-all icons; `expandable.expandIcon` is deprecated ([#1031](https://github.com/antdv-next/antdv-next/pull/1031))
* feat(typography): support the `shimmer` effect ([#1033](https://github.com/antdv-next/antdv-next/pull/1033))
* feat(border-beam): configure each beam through `items` ([#1033](https://github.com/antdv-next/antdv-next/pull/1033))
* feat(listy): support `rowHoverable` ([#1033](https://github.com/antdv-next/antdv-next/pull/1033))
* feat(tabs): add `more.open` / `more.onOpenChange`; `more.visible` / `more.onVisibleChange` are deprecated ([#1033](https://github.com/antdv-next/antdv-next/pull/1033))
* feat(menu): support the `tooltip` config to customize or disable the tooltip of menu items in inline collapsed mode ([#1004](https://github.com/antdv-next/antdv-next/pull/1004))
* feat(radio, checkbox): RadioGroup and CheckboxGroup support `classes` / `styles` (`root`, `item`, `itemIcon`, `itemLabel`); feat(dropdown): add the `menu` semantic DOM ([#1032](https://github.com/antdv-next/antdv-next/pull/1032))
* feat(input, textarea, mentions): support `allowClear.tabIndex` and merge `allowClear` field by field with the ConfigProvider config; InputNumber `allowClear` follows the same merge rules; add the `locale.global.clear` text ([#1029](https://github.com/antdv-next/antdv-next/pull/1029))
* feat(select, cascader, tree-select): the clear button gets a localized accessible label, customizable via `allowClear.label` ([#1031](https://github.com/antdv-next/antdv-next/pull/1031))
* feat(upload): add the `focus` event; feat(splitter): collapse buttons use localized labels (`locale.Splitter`); feat(table): row selection uses localized accessible names and the selection menu trigger is keyboard accessible ([#1030](https://github.com/antdv-next/antdv-next/pull/1030))
* feat(pagination): add the `hy_AM` and `sq_AL` locales (requires `@v-c/pagination` 1.2.0)

**💥 Breaking Changes**

* **alert**: the new `containerBorderRadius` component token replaces the `borderRadius` component token, which clashed with the global token of the same name. If you set the Alert radius directly through `components.Alert.borderRadius`, move it to `containerBorderRadius`; `borderRadius` keeps its local Global Token meaning ([#1019](https://github.com/antdv-next/antdv-next/pull/1019), #59305)
* **slider**: the deprecated `afterChange` event is removed; the end-of-drag callback is reported through `changeComplete` only ([#997](https://github.com/antdv-next/antdv-next/pull/997))

**🐞 Fixes**

* fix(date-picker): DatePicker / RangePicker did not forward `autoComplete` to the inner input; `autocomplete="off"` is now rendered by default and can be overridden via `autoComplete` / `autocomplete` ([#1036](https://github.com/antdv-next/antdv-next/pull/1036), [#1027](https://github.com/antdv-next/antdv-next/issues/1027))
* fix(alert): the `click`, `mouseenter` and `mouseleave` events never fired ([#1020](https://github.com/antdv-next/antdv-next/pull/1020))
* fix(pagination): the default text was Chinese when no locale was configured ([#1010](https://github.com/antdv-next/antdv-next/pull/1010)); a boolean `showSizeChanger` did not inherit `selectProps` from ConfigProvider and `showQuickJumper.goButton` render functions were not rendered ([#1008](https://github.com/antdv-next/antdv-next/pull/1008)); `disabled` applies to every pagination item and the simple-mode next button is reachable with Tab (requires `@v-c/pagination` 1.2.0)
* fix(popover, popconfirm): with a preset color only the arrow changed color while the panel background stayed the same ([#1012](https://github.com/antdv-next/antdv-next/pull/1012)); the Popover overlay structure broke when `title` was the number `0` ([#1014](https://github.com/antdv-next/antdv-next/pull/1014))
* fix: numeric `0` content is no longer treated as empty in Result, Input.OTP, Upload ([#1022](https://github.com/antdv-next/antdv-next/pull/1022)), the Drawer `footer` ([#1002](https://github.com/antdv-next/antdv-next/pull/1002)), the OTP separator (#59518), the Upload `showUploadList.extra` (#59438) and the Transfer `selectAllLabels` (#59487)
* fix(popconfirm, cascader): the function source was rendered into the DOM when a render function returned `null` ([#1011](https://github.com/antdv-next/antdv-next/pull/1011))
* fix(modal): `Modal.confirm` with `icon: false` did not hide the default icon ([#1006](https://github.com/antdv-next/antdv-next/pull/1006)); the ConfigProvider modal confirm icon configs did not take effect ([#1007](https://github.com/antdv-next/antdv-next/pull/1007))
* fix(notification): the `wrapper`, `section`, `close` and `progress` semantic classes and styles did not take effect ([#1009](https://github.com/antdv-next/antdv-next/pull/1009)); notice content keeps pointer events during the leave animation (#59435); hover is scoped to the list content and released on unmount (requires `@v-c/notification` 2.0.6)
* fix(table): select-all includes tree descendants (#59342); the selection menu scope (#59570); the hover background of a sorted fixed header (#59554)
* fix(input): Password `v-model:icon-visible` did not work and the `iconvisible` attribute leaked to the native input ([#986](https://github.com/antdv-next/antdv-next/pull/986)); Input.Search renders its input with `type="search"` ([#987](https://github.com/antdv-next/antdv-next/pull/987)) and consumes `inputSearch.searchIcon` from ConfigProvider ([#989](https://github.com/antdv-next/antdv-next/pull/989)); Input.OTP did not fire `focus` and did not move back to the first empty cell on focus ([#993](https://github.com/antdv-next/antdv-next/pull/993)), and keeps the digits when pasting formatted text (#59580)
* fix(tree-select): applies the ConfigProvider `class` / `style`, and root styles no longer leak into the popup ([#1030](https://github.com/antdv-next/antdv-next/pull/1030))
* fix(select): inherits `allowClear` from the ConfigProvider `select` config while AutoComplete keeps its default `allowClear: false` ([#1025](https://github.com/antdv-next/antdv-next/pull/1025)); the Form.Item status no longer affects the `popupRender` content (#59463)
* fix(mentions): consumes the global `allowClear` config from ConfigProvider, including its `disabled` field ([#998](https://github.com/antdv-next/antdv-next/pull/998))
* fix(slider): the vertical Slider tooltip was always placed on the left in LTR mode ([#1034](https://github.com/antdv-next/antdv-next/pull/1034)); focus stays on the dragged handle after the drag ends (requires `@v-c/slider` 1.1.5)
* fix(qrcode): the refresh button was rendered even without a `refresh` listener ([#1021](https://github.com/antdv-next/antdv-next/pull/1021)); aria attributes are passed through to the root `svg` (requires `@v-c/qrcode` 1.0.2)
* fix(result): the three status illustrations now match upstream instead of the legacy v4 artwork ([#1024](https://github.com/antdv-next/antdv-next/pull/1024))
* fix(segmented): props no longer leak into root DOM attributes ([#1026](https://github.com/antdv-next/antdv-next/pull/1026))
* fix(masonry): `items.children` takes precedence over `itemRender` ([#996](https://github.com/antdv-next/antdv-next/pull/996))
* fix(listy): `onScroll` is no longer inherited as a prop, and the `scroll` event is emitted correctly ([#995](https://github.com/antdv-next/antdv-next/pull/995))
* fix(image): `mask.closable` in the preview config did not work ([#984](https://github.com/antdv-next/antdv-next/pull/984))
* fix(tour): `closeIcon` passed as a render function was not rendered ([#1003](https://github.com/antdv-next/antdv-next/pull/1003))
* fix(progress): `aria-label` and `aria-labelledby` never reached the DOM ([#1015](https://github.com/antdv-next/antdv-next/pull/1015))
* fix(tree, table): the virtual scrollbar background did not apply because of a CSS variable prefix mismatch (`--rc-` → `--vc-`) ([#1001](https://github.com/antdv-next/antdv-next/pull/1001)); smooth touch scrolling stops once a step is under one pixel (requires `@v-c/virtual-list` 1.1.3)
* fix(avatar): keeps the responsive size at larger breakpoints (#59446)
* fix(upload): preserves the `linkProps` `onClick` handler (#59324)
* fix(descriptions): nested Descriptions styles are isolated from each other (#59547)
* fix(color-picker): restores the compact InputNumber controls (#59538)
* fix(tooltip): the radius limit rule applies to the panel container (#59568)
* fix(typography): the edit button no longer nests button semantics (#59112)
* fix(form): `aria-describedby` points at warning-only messages (#59443)
* fix(locale): improved Romanian (`ro_RO`) translations (#59528)

**📖 Documentation**

* docs: the home page is responsive on mobile screens ([#999](https://github.com/antdv-next/antdv-next/pull/999)), the serene theme icon on the home page shows again ([#992](https://github.com/antdv-next/antdv-next/pull/992)), the duplicate SkeletonAvatar section is removed and dead anchors are fixed ([#1028](https://github.com/antdv-next/antdv-next/pull/1028)), and the logos in docs and demos are replaced with the antdv-next icon ([#991](https://github.com/antdv-next/antdv-next/pull/991))
* docs(mentions): document `validateSearch` with the corrected callback signature (#59484); docs(descriptions): correct the `column` description (#59533); docs(watermark): correct the `fontWeight` type; fix typos and demo labels in the Carousel and Cascader docs (#59516, #59523)

**🧰 Infrastructure & Dependencies**

* chore(deps): upgrade `@v-c/picker` 1.5.3 (forwards `autoComplete` / `name` / `required` to the input), `@v-c/input` 1.2.0, `@v-c/pagination` 1.2.0, `@v-c/notification` 2.0.6, `@v-c/slider` 1.1.5, `@v-c/qrcode` 1.0.2 and `@v-c/virtual-list` 1.1.3
* refactor(style): remove the legacy IE styles of Notification and Avatar (#59520), the obsolete Descriptions no-label styles (#59555) and the legacy collapse motion styles (#59496); font weights use numeric values (#59478)
* chore(sync): advance ant-design upstream tracking to `6931029095` (after 6.6.5, including part of the 6.7 fixes)

## V1.6.0

Release Date: 2026-10-02

This release is a performance pass: the derived design token chain is shared across component instances, style hooks resolve the token once, the wrapper layers forward only the props that are actually set to `@v-c/*`, Table hands `@v-c/table` referentially stable column config, and the delayed style-removal timer no longer keeps unmounted component trees in memory. On a production build, 1000 Buttons hot-mount in 116 ms instead of 157 ms with the heap down from 92 MB to 48 MB, 200 DatePickers go from 368 ms to 156 ms, and a 1000-row Table cold-mounts in 225 ms instead of 439 ms. `@antdv-next/cssinjs` 1.1.0 ships alongside with new public APIs, and `@v-c/util`, `trigger`, `picker`, `select`, `table`, `menu` and `tooltip` move to their matching stable releases; since the dependency floor moves as a whole, this is a minor release. It also advances ant-design upstream tracking to `820e1a8c2d` and fixes a batch of Form validation, Alert, Drawer, Descriptions, ColorPicker and ConfigProvider issues; the IDE web-types are now generated from `global.d.ts` and cover all 128 global components.

**⚡ Performance**

All numbers are production builds on the same machine (Apple M2 Pro, Chrome 154), 3 pages × 5 hot mounts averaged, compared with 1.5.6:

| scene | instances | hot mount ms | heap MB |
| --- | ---: | ---: | ---: |
| Button | 1000 | 157 → 116 | 92 → 48 |
| Input | 500 | 91 → 65 | 54 → 27 |
| Select | 500 | 305 → 200 | 80 → 77 |
| DatePicker | 200 | 368 → 156 | 61 → 47 |
| Menu (inline, 500 items) | 1 | 206 → 143 | 77 → 47 |
| Form (100 Form.Item + Input) | 1 | 84 → 57 | 40 → 21 |
| Table (1000 rows, cold mount) | 1 | 439 → 225 | 64 → 57 |
| typical admin page (menu + filter form + paginated table) | 1 | 50 → 38 | 18 → 13 |

* perf(theme): the derived design token is computed once per ConfigProvider / DesignTokenProvider / StyleProvider combination and shared by every component instance under it; previously each style hook rebuilt the whole derivation chain, and a Button paid for four of them. Computeds per component instance: Button 219 → 51, Input 263 → 65, FormItem + Input 901 → 178 (via `@antdv-next/cssinjs` 1.1.0)
* perf(theme): `genStyleHooks` resolves `useToken()` once and hands it to both the component style hook and the CSS variable register; `useStyleRegister` keeps a single computed (the cache path), `useBaseConfig` / `useComponentBaseConfig` return getter refs, and `usePrefix` / `useCSP` are memoized per config ref
* perf(date-picker, select, menu): the wrappers forward only the props that are set to `@v-c/picker`, `@v-c/select` and `@v-c/menu` instead of spreading every declared prop (mostly `undefined`) into layers that normalise them again; props normalisation and reactive proxy spreads used to account for about a third of DatePicker mount time
* perf(table): `InternalTable` hands `@v-c/table` referentially stable columns, column transforms and expandable config, and reuses the source column list when no column is `responsive`; these objects used to be rebuilt on every render, which `@v-c/table` treated as a column change and re-rendered every row and cell. Rows and cells now render exactly once per mount, 1000 rows cold mount 439 → 225 ms
* perf(semantic): `classes` / `styles` resolve the merged component props object only for the function form; plain objects no longer pay for a full spread per instance
* perf(form): a `validateDebounce` wait timer is released as soon as a newer event arrives or the item unmounts, so each Form.Item keeps at most one timer instead of one per keystroke
* fix(cssinjs): the 500 ms delayed style-removal timer now lives at module level and no longer retains the unmounted component tree (computeds, DOM refs, app root) through its closure. Heap retained 300 ms after unmounting 1000 Buttons drops from 79 MB to 2.4 MB; the 500 ms delay kept for Transition is unchanged
* perf(vc): `@v-c/trigger` 1.1.6 creates its alignment / position-tracking effects on first open, so closed Triggers no longer hold them; `@v-c/table` 1.3.4 keeps one hover memo per row instead of a computed per cell per render and measures the scrollbar only with `scroll.y` / `sticky`; `@v-c/picker` 1.5.2, `@v-c/select` 1.2.8, `@v-c/menu` 1.4.2 and `@v-c/tooltip` 1.1.4 forward only defined props between their layers and replace per-prop computeds with getter refs. Computeds per instance: Select 329 → 140, DatePicker 367 → 111, Menu item 262 → 70, Table row 47 → 9

**🐞 Fixes**

* fix(form): event-driven validation (change / blur / focus) honours `validateDebounce`: `validating` is published right away while the rules run after the wait; `validateFields`, `submit` and rule checks stay immediate ([#981](https://github.com/antdv-next/antdv-next/pull/981))
* fix(form): an async validation superseded by a newer one, `clearValidate` or `resetField` no longer writes its stale result; `resetField` no longer swallows the user's next change when the value did not actually change ([#977](https://github.com/antdv-next/antdv-next/pull/977))
* fix(table): Shift-clicking the selection checkbox triggers range selection and `rowSelection.onSelect` receives the click event instead of the change event; with `preserveSelectedRowKeys`, `onSelect` / `onSelectAll` / `onSelectMultiple` receive the preserved records that are no longer in the current data (#59449); the fixed selection header `z-index` matches ant-design ([#968](https://github.com/antdv-next/antdv-next/pull/968)); scrolling to the first row after pagination, sorting or filtering reads the scroll config merged with ConfigProvider `table.scroll` ([#969](https://github.com/antdv-next/antdv-next/pull/969))
* fix(alert): the object form of `closable` supports `onClose` / `afterClose` callbacks and `disabled`, ConfigProvider `alert.closeIcon` takes effect and the ref exposes `nativeElement` ([#971](https://github.com/antdv-next/antdv-next/pull/971), #59432); the close button's semantic class is no longer emitted twice and the icon's semantic class matches React (#59384)
* fix(drawer): `extra` renders as a direct child of the header instead of nesting inside `header-title` ([#975](https://github.com/antdv-next/antdv-next/pull/975)); the never-implemented `afterOpenChange` event declaration and docs are removed ([#976](https://github.com/antdv-next/antdv-next/pull/976))
* fix(descriptions): in bordered mode the semantic `classes` / `styles` apply to the cell instead of the inner `span`, and `attrs.style` is merged in ([#972](https://github.com/antdv-next/antdv-next/pull/972)); an empty label / content no longer renders an empty `span` ([#973](https://github.com/antdv-next/antdv-next/pull/973))
* fix(color-picker): `class` / `style` and other attrs go to the trigger instead of the panel ([#966](https://github.com/antdv-next/antdv-next/pull/966)); clearing the colour no longer emits `change` and `update:value` twice ([#964](https://github.com/antdv-next/antdv-next/pull/964)); the `showText` function and slot receive `{ color }` instead of a double-wrapped object ([#962](https://github.com/antdv-next/antdv-next/pull/962), [#963](https://github.com/antdv-next/antdv-next/pull/963))
* fix(config-provider): the `popupMatchSelectWidth`, `popupOverflow`, `calendar`, `carousel`, `cardMeta`, `ribbon` and `warning` configs reach the components ([#967](https://github.com/antdv-next/antdv-next/pull/967))
* fix(date-picker): consume ConfigProvider `datePicker.allowClear` / `clearIcon` ([#970](https://github.com/antdv-next/antdv-next/pull/970)); RangePicker reads the `DatePicker` locale instead of the `Calendar` one ([#978](https://github.com/antdv-next/antdv-next/pull/978))
* fix(card): fall back to `tabProps.defaultActiveKey` when `defaultActiveTabKey` is not set ([#978](https://github.com/antdv-next/antdv-next/pull/978))
* fix(cascader): ConfigProvider `cascader.clearIcon` no longer triggers the deprecated `clearIcon` warning
* fix(dropdown, tooltip, popover): a plain-text or Fragment default slot on the trigger is wrapped in a `span`, so the popup still opens when there is no element to attach events to ([#979](https://github.com/antdv-next/antdv-next/pull/979))
* fix(select, dropdown, mentions): the `_InternalPanelDoNotUseOrYouWillBeFired` pure panels no longer leak undeclared attrs onto the wrapper `div` ([#980](https://github.com/antdv-next/antdv-next/pull/980))
* fix(float-button): `update:open` is emitted only when the open state actually changes ([#983](https://github.com/antdv-next/antdv-next/pull/983))
* fix(flex): ConfigProvider `flex.style` is applied to the rendered style ([#982](https://github.com/antdv-next/antdv-next/pull/982))
* fix(carousel): vertical carousels are no longer mirrored in RTL, including when the orientation comes from `dotPlacement` (#59436)
* fix(mentions, tree-select): the empty state calls `renderEmpty` with the correct component names `Mentions` / `TreeSelect` (#59364)
* fix(breadcrumb): menu item links no longer get an `undefined` prefix when there is no `href` (#59423)
* fix(tree): DirectoryTree Shift range selection works again with numeric keys (#59375)
* fix(transfer): removing items in one-way mode clears the right-hand selection (#59428)
* fix(types): resolve the type errors vue-tsc reported in the sources: `useLocale` returns a readonly tuple, and a few internal types in Carousel, Table, Tag, Timeline and FormItem are tightened without runtime changes

**📖 Documentation**

* docs(table): the three `scroll` fields are marked as supporting global config; docs(form): document that the `horizontal` layout stacks labels above controls at viewports of `575px` or less, and how to customise that through the `xs` settings of `labelCol` / `wrapperCol` (#59398, #59417)

**🧰 Infrastructure & Dependencies**

* chore(cssinjs): `@antdv-next/cssinjs` 1.1.0 adds `createGlobalCache` + `useGlobalCacheEntry` (a shareable reactive cache entry plus per-instance reference counting), `createCacheToken`, and the `GlobalCacheEntry` and `UseToken` type exports; `onCacheRemove` callbacks receive the `StyleContextProps` as a third argument so they can be module-level functions instead of closures over the hook scope
* chore(deps): upgrade `@v-c/util` 1.3.2 (adds `pickDefined`), `@v-c/trigger` 1.1.6, `@v-c/picker` 1.5.2, `@v-c/select` 1.2.8, `@v-c/table` 1.3.4, `@v-c/menu` 1.4.2, `@v-c/tooltip` 1.1.4, `@v-c/notification` 2.0.5 (repeated pauses no longer bill the paused span into the elapsed time) and `@v-c/tree-select` 1.1.3
* chore(web-types): the IDE web-types are generated with `global.d.ts` as the single source of tags and cover all 128 global components (25 of them, such as the layout sections, radio, textarea, tab pane and table column, had no entry before, and 17 pseudo tags like `a-参数` were emitted); doc headings resolve to real components, `~~prop~~` rows are marked deprecated, `extends` can omit parent items, and markdown escapes and entities in attribute types are cleaned up (`Record<K, V>` is no longer stripped as an HTML tag); `a-textarea` goes from 3 to 24 attributes and zh descriptions cover 1603 / 1685 attributes; `global.d.ts` declares `AListy`, `ATableColumnGroup`, `ACheckableTagGroup`, `AMentionsOption` and `AMenuDivider` ([#965](https://github.com/antdv-next/antdv-next/issues/965))
* chore(perf): add the `tests/perf` reactive-count regression test (computeds / watchers / child components per component instance, failing above the committed baseline), the `pnpm bench` browser benchmark (headless Chrome over CDP, reporting cold / hot mount time, mounted heap, heap retained after unmount and interaction time, with `--profile` recording a CPU profile) and the `VC_LOCAL` alias for testing against local `@v-c/*` builds
* chore(sync): ant-design upstream tracking advances to `820e1a8c2d` (after 6.6.5); incidental deprecated API usages in tests migrate to the current APIs

## V1.5.6

Release Date: 2026-09-25

This release fixes popups that land in the wrong place for one frame when the page carries a global transition style: a common "reduced motion" reset takes effect when the OS asks for reduced motion (e.g. Windows with "Animation effects" turned off), and popups aligned to the right or bottom such as Dropdown, Select and Tooltip used to paint their first frame at the viewport edge before jumping into place. It also upgrades a batch of `@v-c/*` foundation packages: the time panel gains keyboard navigation and screen-reader semantics, Tab and `autoFocus` move focus into the Dropdown menu, and DatePicker's default dayjs config loads in native Node ESM. Collapse `v-model:active-key` now updates, and the Menu event types are exported.

**✨ Features**

* feat(time-picker, date-picker): keyboard navigation in the time panel — Arrow Up / Down move the cursor and skip disabled cells, Enter / Space select it; time columns and cells get `listbox` / `option` semantics with localized labels (via `@v-c/picker` 1.5.0)
* feat(listy): a function `rowKey` receives the item's index in `items` as its second argument; grouping does not change it (via `@v-c/listy` 1.2.0)
* feat(menu): export the `MenuInfo` and `SelectInfo` event types ([#961](https://github.com/antdv-next/antdv-next/pull/961), [#693](https://github.com/antdv-next/antdv-next/issues/693))

**🐞 Fixes**

* fix(trigger): with a global `transition-duration` on the page (e.g. the common `prefers-reduced-motion` reset), right- or bottom-aligned popups (a `bottomRight` Dropdown, a `top` Tooltip, …) no longer paint their first frame at the viewport edge; the Tooltip frame could also make the page briefly scrollable (via `@v-c/trigger` 1.1.5)
* fix(dropdown): pressing Tab while the popup is open moves focus into the menu instead of closing it, also when the menu is wrapped in another element; `autoFocus` now works and focuses without scrolling the page, matching antd (via `@v-c/dropdown` 1.1.1)
* fix(menu): calling `focus()` through the ref no longer throws (via `@v-c/menu` 1.4.1)
* fix(date-picker): the default dayjs config loads in native Node ESM (e.g. when SSR externalizes dependencies) instead of failing with `ERR_MODULE_NOT_FOUND` (via `@v-c/picker` 1.5.0)
* fix(collapse): the `v-model:active-key` binding updates as expected ([#960](https://github.com/antdv-next/antdv-next/pull/960))

**📖 Documentation**

* docs(faq): add ["Why do popups have no animation, or flash at the viewport edge before settling?"](/docs/vue/faq#popup-animation-missing-with-reduced-motion), covering how the reduced-motion reset affects popups, the OS settings that trigger it, how to check it and how to fix it

**🧰 Infrastructure & Dependencies**

* chore(deps): upgrade `@v-c/trigger` 1.1.5, `@v-c/util` 1.3.1, `@v-c/menu` 1.4.1, `@v-c/dropdown` 1.1.1, `@v-c/listy` 1.2.0 and `@v-c/picker` 1.5.0. In `@v-c/util`, `dynamicCSS` no longer throws when the page has no `<head>` / `<body>`, and `set` no longer mutates the source object when removing a nested value
* chore(build): the UMD bundles now read the global names of `dayjs` and its plugins and locales from dayjs's own UMD files, so they always match the dayjs builds on the CDN (`@v-c/picker` 1.5.0 imports dayjs plugins with a `.js` extension); the post-build browser bundle check verifies the global every external dependency of the UMD bundles reads, and the build fails on an external without a configured global instead of letting the bundler guess its name

## V1.5.5

Release Date: 2026-09-25

This release advances ant-design upstream tracking to the master after **6.6.5** (`2a04506177`) and starts tracking `ant-design/cssinjs-util`. Table gains resizable columns, Tabs adds `scrollPosition`, Message supports `stack`, and Splitter can animate collapsing; `@antdv-next/cssinjs` 1.0.7 ships alongside it, adding `extraCssVarPrefixCls` to `genStyleHooks` and a CSP `nonce` on CSS variable styles. It also fixes a batch of Vue-adaptation issues: kebab-case `<a-table-column>` attributes being ignored, string / array `style` values throwing, props leaking to the DOM in several components, slots and events not taking effect in Avatar / Alert / Breadcrumb / Cascader / Card and others, and Checkbox / Radio `id`, `name` and `blur` not reaching the native input.

**✨ Features**

* feat(table): columns support `resizable` drag-to-resize with a new `resizeColumn` event `(width, column, columnKey)`, using `minWidth` as the lower bound; group columns do not accept `resizable` and are resized through their leaf columns ([#327](https://github.com/antdv-next/antdv-next/issues/327))
* feat(tabs): add `scrollPosition` to control how the active tab is scrolled into view when switching ([#954](https://github.com/antdv-next/antdv-next/pull/954), [#916](https://github.com/antdv-next/antdv-next/pull/916), #39433)
* feat(message): add the `stack` option, and fix semantic `list` class / style forwarding and the reactivity of holder config ([#927](https://github.com/antdv-next/antdv-next/pull/927))
* feat(splitter): add `collapsible.motion`; when enabled, collapsing is animated with the global `motionDurationSlow` and `motionEaseInOut` tokens ([#913](https://github.com/antdv-next/antdv-next/pull/913))
* feat(cssinjs): `genStyleHooks` gains an `extraCssVarPrefixCls` option that takes an array or `({ prefixCls, rootCls }) => string[]` to inject component CSS variables for extra classes; the function form is re-evaluated when `prefixCls` changes (ant-design/cssinjs-util#36, #37)

**🐞 Fixes**

* fix(table): kebab-case `<a-table-column>` attributes such as `data-index` and `min-width` are now resolved instead of rendering empty cells; a bare `resizable` attribute is treated as `true` ([#945](https://github.com/antdv-next/antdv-next/pull/945))
* fix(table): with `preserveSelectedRowKeys`, selecting across pages no longer drops initially selected records from `rowSelection.onChange` ([#881](https://github.com/antdv-next/antdv-next/pull/881)); support semantic pagination styling through Table's `pagination.classes` / `pagination.styles` ([#849](https://github.com/antdv-next/antdv-next/pull/849)); RTL now comes from ConfigProvider `direction` only, matching ant-design ([#907](https://github.com/antdv-next/antdv-next/pull/907)); columns hidden by `responsive` still apply a controlled `filteredValue` ([#886](https://github.com/antdv-next/antdv-next/pull/886), #59198)
* fix(card): rename the embedded Tabs class to `ant-card-head-tabs` so style overrides apply again ([#937](https://github.com/antdv-next/antdv-next/pull/937)); semantic `classes` / `styles` functions receive the resolved `variant` ([#939](https://github.com/antdv-next/antdv-next/pull/939)); the `tabBarExtraContent` slot takes priority over the prop of the same name ([#941](https://github.com/antdv-next/antdv-next/pull/941))
* fix(avatar): fall back to `icon` or the default slot when the image fails to load ([#889](https://github.com/antdv-next/antdv-next/pull/889)), and reset that fallback when only `srcSet` changes ([#908](https://github.com/antdv-next/antdv-next/pull/908)); emit `click` when clicked ([#906](https://github.com/antdv-next/antdv-next/pull/906)); expose `nativeElement` via ref and export an `AvatarRef` type ([#909](https://github.com/antdv-next/antdv-next/pull/909))
* fix(badge): the horizontal `offset` is no longer flipped under RTL ([#912](https://github.com/antdv-next/antdv-next/pull/912)); fractional horizontal offsets are no longer truncated ([#948](https://github.com/antdv-next/antdv-next/pull/948), #59314); hide the badge when `text="0"` and `showZero` is not set ([#911](https://github.com/antdv-next/antdv-next/pull/911))
* fix(cascader): make the `loadingIcon` prop work and support a `loadingIcon` slot ([#946](https://github.com/antdv-next/antdv-next/pull/946)); make the top-level `clearIcon` take effect ([#953](https://github.com/antdv-next/antdv-next/pull/953)); stop `dropdownStyle` leaking into DOM attributes ([#952](https://github.com/antdv-next/antdv-next/pull/952))
* fix(alert): the `icon` slot is honored instead of always falling back to the default icon ([#898](https://github.com/antdv-next/antdv-next/pull/898)); the close animation plays with a custom `prefixCls` ([#899](https://github.com/antdv-next/antdv-next/pull/899))
* fix(breadcrumb): emit `clickItem` when an item is clicked ([#928](https://github.com/antdv-next/antdv-next/pull/928)); a menu item's `label` takes priority over `title` ([#929](https://github.com/antdv-next/antdv-next/pull/929))
* fix(input): no border flash when switching away from the borderless variant at runtime ([#862](https://github.com/antdv-next/antdv-next/pull/862), #59269); restore the Input.Password visibility-toggle icon styles ([#938](https://github.com/antdv-next/antdv-next/pull/938), #57271)
* fix(input-number): align `allowClear` behavior and clear-icon styles with Input, support ConfigProvider config, and fix the layout with controls, suffix and spinner mode ([#876](https://github.com/antdv-next/antdv-next/pull/876), #59251)
* fix(date-picker, time-picker): the `#prefix` slot now renders; complete RangePicker slot types and export `TimeRangePickerSlots`, and warn on the deprecated `addon` slot as well ([#863](https://github.com/antdv-next/antdv-next/pull/863))
* fix(upload): `customRequest` and `defaultRequest` types allow returning an `{ abort }` handle (#59382); file names are no longer focusable buttons when no preview handler is registered ([#924](https://github.com/antdv-next/antdv-next/pull/924), #59295); `Upload.Dragger` keeps the height from `style` when `height` is unset and applies a numeric `height` in pixels ([#923](https://github.com/antdv-next/antdv-next/pull/923), #59319)
* fix(transfer): with search enabled, Shift selection only applies to filtered items ([#947](https://github.com/antdv-next/antdv-next/pull/947), #59348); clear stale selections when `dataSource` keys change type ([#886](https://github.com/antdv-next/antdv-next/pull/886), #59166); the `footer` callback and slot always receive `{ direction }` ([#922](https://github.com/antdv-next/antdv-next/pull/922), #59303)
* fix(tree): DirectoryTree Shift range selection skips `disabled` and `selectable: false` nodes (#59341)
* fix(typography): when editable with a `triggerType` that includes `'text'`, clicking the text starts editing and still emits `click` (#59325)
* fix(checkbox, radio): CheckboxGroup no longer includes removed options' values in `change` / `update:value`, and keeps registration in sync when `value` or `skipGroup` changes ([#894](https://github.com/antdv-next/antdv-next/pull/894)); Checkbox and Radio `id` and `name` now reach the native `<input>` and `blur` is emitted, so Form `validateTrigger: 'blur'` works (via `@v-c/checkbox` 1.0.2)
* fix: Result, Message, Notification, Avatar and Modal keep a numeric `0` as custom content instead of falling back to the built-in icon ([#917](https://github.com/antdv-next/antdv-next/pull/917), #59153); Form.Item `extra` ([#920](https://github.com/antdv-next/antdv-next/pull/920), #59289) and Descriptions `title` / `extra` ([#919](https://github.com/antdv-next/antdv-next/pull/919), #59125) render when they are `0`
* fix: string or array `style` values no longer fail or throw in Avatar, Modal, Tree, Transfer and Typography ([#943](https://github.com/antdv-next/antdv-next/pull/943)); FloatButton, Listy and Tour widen their `style` type to `StyleValue` ([#955](https://github.com/antdv-next/antdv-next/pull/955))
* fix(rate, carousel, collapse): Rate `size` ([#902](https://github.com/antdv-next/antdv-next/pull/902)), Carousel `effect` ([#942](https://github.com/antdv-next/antdv-next/pull/942)) and the Collapse panel `content` ([#959](https://github.com/antdv-next/antdv-next/pull/959)) no longer leak into DOM attributes; Rate `direction` and Carousel `verticalSwiping` are removed from the types, since they always come from ConfigProvider and `vertical` respectively (#59379, #59366)
* fix(color-picker): stop mutating user-provided presets while rendering ([#857](https://github.com/antdv-next/antdv-next/pull/857), #59272); when `disabled`, the clear button is no longer clickable, focusable or hover-highlighted ([#886](https://github.com/antdv-next/antdv-next/pull/886), #59164)
* fix(notification): `list` / `listContent` semantic classes and styles configured via `useNotification` and ConfigProvider are now applied ([#936](https://github.com/antdv-next/antdv-next/pull/936))
* fix(button): `variant="solid"` renders solid primary again instead of falling back to outlined ([#934](https://github.com/antdv-next/antdv-next/pull/934))
* fix(tabs): Tabs inherits ConfigProvider `direction`, fixing RTL layout inside `App` ([#884](https://github.com/antdv-next/antdv-next/pull/884))
* fix(tour): button callbacks receive the click event ([#949](https://github.com/antdv-next/antdv-next/pull/949), #59332)
* fix(anchor): fix external-link navigation, per-link `targetOffset` highlighting, and competing scroll animations on repeated clicks ([#900](https://github.com/antdv-next/antdv-next/pull/900))
* fix(auto-complete): `focus()`, `blur()` and `scrollTo()` are available via ref ([#905](https://github.com/antdv-next/antdv-next/pull/905))
* fix(splitter): panel sizes respect `min` / `max` again after the container is resized ([#886](https://github.com/antdv-next/antdv-next/pull/886), #59084)
* fix(skeleton): numeric element sizes are applied in pixels ([#865](https://github.com/antdv-next/antdv-next/pull/865))
* fix(statistic): format correctly when `precision` is `NaN`, and do not throw on a non-function `valueRender` ([#933](https://github.com/antdv-next/antdv-next/pull/933))
* fix(affix): fix the always-`false` style comparison in `lazyUpdatePosition` so scroll frames skip redundant measurement ([#896](https://github.com/antdv-next/antdv-next/pull/896))
* fix(theme): `fontHeight`, `fontHeightSM` and `fontHeightLG` follow custom `fontSize` / `lineHeight` tokens ([#918](https://github.com/antdv-next/antdv-next/pull/918), #59298)
* fix(tooltip): narrow the `motion` type to the supported `{ name?: string }` ([#926](https://github.com/antdv-next/antdv-next/pull/926), #59288)
* fix(drawer): using the deprecated `destroyOnClose` now warns and points to `destroyOnHidden` ([#921](https://github.com/antdv-next/antdv-next/pull/921), #59299); correct misdirected deprecation warnings and annotations in Drawer, Cascader, Select, TreeSelect, Button and Slider ([#935](https://github.com/antdv-next/antdv-next/pull/935)); remove leftover upstream version numbers and React references from warnings and comments ([#944](https://github.com/antdv-next/antdv-next/pull/944))
* fix(float-button, mentions): mark `BackTopProps` and Mentions `OptionProps` as deprecated and add a `FloatButtonBackTopProps` alias ([#886](https://github.com/antdv-next/antdv-next/pull/886), #58949)
* fix(locale): fill in missing DatePicker placeholders and Carousel accessibility labels for multiple locales ([#950](https://github.com/antdv-next/antdv-next/pull/950), #59351)
* fix(cssinjs): with CSP enabled, component CSS variable style tags now carry the `nonce` too (ant-design/cssinjs-util#38)

**📖 Documentation**

* docs: zh-CN and en-US docs now share the same heading structure and anchors; zh-CN headings declare the same ids as their en-US counterparts, and search-index anchors match the rendered pages ([#957](https://github.com/antdv-next/antdv-next/pull/957))
* docs: normalize semantic class terminology and Semantic DOM headings ([#874](https://github.com/antdv-next/antdv-next/pull/874), [#872](https://github.com/antdv-next/antdv-next/pull/872)); normalize component version markers and remove leftover upstream version references ([#877](https://github.com/antdv-next/antdv-next/pull/877), [#895](https://github.com/antdv-next/antdv-next/pull/895)); fix semantic preview highlights, borders, placeholders, clear buttons and popup coverage ([#914](https://github.com/antdv-next/antdv-next/pull/914), [#871](https://github.com/antdv-next/antdv-next/pull/871), [#870](https://github.com/antdv-next/antdv-next/pull/870), [#869](https://github.com/antdv-next/antdv-next/pull/869), [#904](https://github.com/antdv-next/antdv-next/pull/904), [#856](https://github.com/antdv-next/antdv-next/pull/856), [#867](https://github.com/antdv-next/antdv-next/pull/867)); complete the Mentions API docs and popup semantic preview ([#910](https://github.com/antdv-next/antdv-next/pull/910)); document how Tooltip realigns after layout changes ([#925](https://github.com/antdv-next/antdv-next/pull/925), #59304)
* docs: the Button loading demo shows an end icon ([#873](https://github.com/antdv-next/antdv-next/pull/873)), the icon demo shows both the `icon` prop and the `#icon` slot ([#930](https://github.com/antdv-next/antdv-next/pull/930)), and the danger demo is reworded ([#890](https://github.com/antdv-next/antdv-next/pull/890)); each group in the Checkbox group demo switches independently ([#887](https://github.com/antdv-next/antdv-next/pull/887)); QRCode demos use the project logo ([#878](https://github.com/antdv-next/antdv-next/pull/878)); Table notes that resizable columns need numeric widths
* docs: correct the Divider `plain` default ([#861](https://github.com/antdv-next/antdv-next/pull/861)) and the Masonry en-US frontmatter that broke the search-index build ([#891](https://github.com/antdv-next/antdv-next/pull/891)); the components overview shows Not Found when a search has no results ([#868](https://github.com/antdv-next/antdv-next/pull/868)) and the zh-CN overview gets its border beam effect back ([#866](https://github.com/antdv-next/antdv-next/pull/866)); extract document heading metadata ([#864](https://github.com/antdv-next/antdv-next/pull/864)); wrap the demo container in ThemeProvider to silence an injection warning ([#882](https://github.com/antdv-next/antdv-next/pull/882))

**🧰 Infrastructure & Dependencies**

* chore(sync): advance ant-design upstream tracking to master `2a04506177` after **6.6.5**, porting the fixes from 6.6.4, 6.6.5 and later that apply to the Vue implementation; start tracking `ant-design/cssinjs-util`, synced to v2.1.2
* chore(deps): release `@antdv-next/cssinjs` 1.0.7 with the `extraCssVarPrefixCls` and CSP `nonce` changes above
* chore(deps): upgrade `@v-c/*`, including `@v-c/tabs` 1.4.2 (`scrollPosition`), `@v-c/table` 1.3.3 (column resizing), `@v-c/checkbox` 1.0.2, `@v-c/slider` 1.1.4 (pushable fixes), `@v-c/virtual-list` 1.1.2 (Tree virtual scroll no longer keeps auto-scrolling after a drag ends), `@v-c/mentions` 1.2.3 (default filtering restored when `filterOption` is not passed), `@v-c/trigger` 1.1.4 (popups realign when their target moves), `@v-c/mutate-observer` 1.0.3 and `@v-c/util` 1.3.0 ([#916](https://github.com/antdv-next/antdv-next/pull/916), [#932](https://github.com/antdv-next/antdv-next/pull/932))
* chore(build): upgrade `vite-plugin-tsx-resolve-types` to 1.1.2 and enable `ignoreTypes` so event-handler types are no longer resolved into runtime props; upgrade UnoCSS to 66.10.5 ([#956](https://github.com/antdv-next/antdv-next/pull/956))
* ci: the size report compares only the final `antd.js` / `antd.esm.js` bundles and runs on every PR ([#860](https://github.com/antdv-next/antdv-next/pull/860)); whitelist PR title types for the semantic check ([#931](https://github.com/antdv-next/antdv-next/pull/931))
* test: adapt the cssinjs hydration test to Vitest 5; remove the Calendar lunar test that asserted on demo source text ([#903](https://github.com/antdv-next/antdv-next/pull/903))

## V1.5.4

Release Date: 2026-09-10

This release advances ant-design upstream tracking to **6.6.3** (`5d20a26a2b`). InputNumber gains `allowClear` and a fix for `defaultValue` never taking effect; size naming is unified to `medium` (`middle` keeps working); the `@v-c/*` foundation packages are upgraded across the board with Dropdown migrating internally to the `open` / `onOpenChange` API. It also ports a batch of upstream fixes: Modal cancel-button callbacks, mask config being mutated, Segmented selected-text color lag, uncontrolled DirectoryTree expansion, numeric `0` content mistaken for empty, plus locale and accessibility gaps. The test infrastructure moves to Vitest 5.

**✨ Features**

* feat(input-number): add `allowClear` (accepts a `{ clearIcon, disabled, label }` object), a `clearIcon` slot, a `clear` event and a `clear` semantic class / style, with clear-button styles; also fix `defaultValue` never being passed to the underlying component so the initial value was not shown
* feat: unify component size naming on `medium` and update every `middle` usage in docs and demos; Card `size="default"` is deprecated in favor of `medium` ([#810](https://github.com/antdv-next/antdv-next/pull/810))
* feat(slider): support `ariaDescribedByForHandle` to link `aria-describedby` on slider handles
* feat(docs): add a `/design.md` page and static file as the single source of design guidance for AI agents

**🐞 Fixes**

* fix(modal): keep calling `onCancel` when `cancelButtonProps.onClick` is provided; both handlers now run (#59255)
* fix(modal, drawer): stop writing `closable` back into a user-provided `mask` object, so dialogs sharing one config object no longer affect each other ([#826](https://github.com/antdv-next/antdv-next/pull/826), #59233)
* fix(form): prevent `Form.Item` controls from shrinking in vertical layout (#59263)
* fix(table): vertically center cell content in virtual tables (#59260); support empty-string values in tree filters ([#809](https://github.com/antdv-next/antdv-next/pull/809), #59141)
* fix(tabs): apply `styles.popup.root` to the "more" dropdown (#59221)
* fix(segmented): switch the selected item's text color in sync with the thumb motion instead of lagging behind (#59046, via `@v-c/segmented` 1.0.5)
* fix(descriptions): preserve item state after reordering when an item's `key` is `0` (#59064)
* fix(tree): DirectoryTree syncs its internal expanded state when `expandedKeys` is not provided, so Shift range selection no longer uses stale state (#59076)
* fix(watermark): skip drawing when the clip size is `0` to avoid zero-sized canvas errors (#59077)
* fix(menu): the horizontal item underline no longer intercepts the pointer, so moving along the bottom edge into a submenu does not close it (#59088)
* fix(drawer): render the header when only `extra` is provided, and treat `0` as a valid `title` / `extra` (#59089)
* fix(alert, empty, statistic): render titles, descriptions, actions, prefixes and suffixes whose content is the number `0` (#59094, #59101)
* fix(skeleton, steps): hide the Skeleton image placeholder SVG from assistive technology; mark the Steps progress icon as a `progressbar` ([#851](https://github.com/antdv-next/antdv-next/pull/851), [#819](https://github.com/antdv-next/antdv-next/pull/819), #59107, #59073)
* fix(config-provider): nested and isolated theme configs inherit `zeroRuntime` ([#844](https://github.com/antdv-next/antdv-next/pull/844), #59250)
* fix(input): Search keeps custom `enterButton` `onMousedown` / `onClick` handlers and no longer fires them twice ([#832](https://github.com/antdv-next/antdv-next/pull/832), #59180); Password respects a controlled `visibilityToggle.visible` ([#808](https://github.com/antdv-next/antdv-next/pull/808), #59168); Password and Tag ignore key-repeat activations ([#802](https://github.com/antdv-next/antdv-next/pull/802), [#803](https://github.com/antdv-next/antdv-next/pull/803), #59135, #59134)
* fix(tag): CheckableTag.Group clears the selection when the controlled `value` is `null`
* fix(float-button): add an invisible hover bridge between the trigger and the popup so hover-triggered menus no longer flicker while the pointer moves ([#836](https://github.com/antdv-next/antdv-next/pull/836))
* fix(breadcrumb): stop mutating the user-provided `menu` config object ([#842](https://github.com/antdv-next/antdv-next/pull/842))
* fix(anchor): align the `click` event signature and parameter names to `(e, link: { title, href })` ([#843](https://github.com/antdv-next/antdv-next/pull/843))
* fix(radio): semantic `classes` / `styles` callbacks receive the correct `checked` and `disabled` state ([#815](https://github.com/antdv-next/antdv-next/pull/815))
* fix(dropdown, select, cascader, tree-select, auto-complete): `popupRender` may return strings, arrays and other non-element nodes; the type is widened to any `VueNode` ([#817](https://github.com/antdv-next/antdv-next/pull/817), #59207)
* fix(date-picker, locale): use `DD.MM.YYYY` field formats for German ([#831](https://github.com/antdv-next/antdv-next/pull/831), #59151); fill in year / quarter / month / week placeholders for 32 locales ([#822](https://github.com/antdv-next/antdv-next/pull/822), #59219); add localized Carousel prev / next labels to 45 locales ([#823](https://github.com/antdv-next/antdv-next/pull/823), #59218); correct Traditional Chinese picker and gradient terms (#59129)

**📖 Documentation**

* docs: align zh-CN and en-US structure and API tables across all components, fix parity issues on Cascader, Collapse, Icon, Input and Layout, and repair broken heading anchors ([#853](https://github.com/antdv-next/antdv-next/pull/853), [#850](https://github.com/antdv-next/antdv-next/pull/850), [#846](https://github.com/antdv-next/antdv-next/pull/846), [#852](https://github.com/antdv-next/antdv-next/pull/852), [#821](https://github.com/antdv-next/antdv-next/pull/821))
* docs: unify `openChange` parameter names ([#827](https://github.com/antdv-next/antdv-next/pull/827), #59236); document the `listy` ConfigProvider config ([#812](https://github.com/antdv-next/antdv-next/pull/812), #59202); add es_US and sq_AL to the i18n docs ([#816](https://github.com/antdv-next/antdv-next/pull/816)); correct the Table filter icon default ([#818](https://github.com/antdv-next/antdv-next/pull/818)), Grid / Splitter API metadata ([#828](https://github.com/antdv-next/antdv-next/pull/828)), the Breadcrumb `itemRender` slot signature ([#841](https://github.com/antdv-next/antdv-next/pull/841)), Rate `defaultValue` ([#837](https://github.com/antdv-next/antdv-next/pull/837)), Badge `count` ([#820](https://github.com/antdv-next/antdv-next/pull/820)), the Alert page ([#830](https://github.com/antdv-next/antdv-next/pull/830)) and Statistic milliseconds wording (#59102)
* docs: add FAQ entries on SVG icon alignment and Vue renderable-content behavior ([#829](https://github.com/antdv-next/antdv-next/pull/829), [#807](https://github.com/antdv-next/antdv-next/pull/807)); align the getting-started guides ([#825](https://github.com/antdv-next/antdv-next/pull/825)); categorize brand icon variants correctly on the Icons page ([#811](https://github.com/antdv-next/antdv-next/pull/811))
* docs(site): move to the shared `@antdv-next/docs-plugins` package and CodeDemo component ([#797](https://github.com/antdv-next/antdv-next/pull/797), [#824](https://github.com/antdv-next/antdv-next/pull/824)); stop sponsor popovers when payment buttons are disabled, fix the pro-components link and awesome page ([#848](https://github.com/antdv-next/antdv-next/pull/848), [#847](https://github.com/antdv-next/antdv-next/pull/847)); add a 404 catch-all route

**🧰 Infrastructure & Dependencies**

* chore(sync): advance ant-design upstream tracking to **6.6.3** at `5d20a26a2b`, porting the fixes applicable to the Vue implementation in this release
* chore(deps): upgrade the foundation packages, including `@v-c/util` 1.2.0, `@v-c/dropdown` 1.1.0, `@v-c/picker` 1.4.0, `@v-c/input-number` 1.1.0, `@v-c/upload` 1.1.0, `@v-c/listy` 1.1.0, `@v-c/menu` 1.4.0, `@v-c/table` 1.3.0, `@v-c/tabs` 1.3.1, `@v-c/tree` 1.2.2, `@v-c/notification` 2.0.4 and `@v-c/select` 1.2.6; Dropdown now uses `open` / `onOpenChange` and DatePicker passes `suffix` internally, with no public API change
* chore(test): move the test toolchain to Vitest 5.0.0 (with `@vitest/ui` and `@vitest/coverage-v8`), Vite 8.3 and `@vue/test-utils` 2.5
* ci: add a package size report workflow with fork PR support and exclude locale bundles from the size check ([#801](https://github.com/antdv-next/antdv-next/pull/801), [#838](https://github.com/antdv-next/antdv-next/pull/838), [#855](https://github.com/antdv-next/antdv-next/pull/855))

## V1.5.3

Release Date: 2026-08-29

This release advances ant-design upstream tracking to **6.6.2** (`621b63dff5`) and brings in a focused round of stability, typing and accessibility fixes. Component work covers numeric `0` content being mistaken for empty, stale responsive Grid alignment classes, Checkbox disabled-state precedence, Select / AutoComplete popup event forwarding, GIF preview resource cleanup in Upload, Menu collapse transitions and RTL navigation in Image. The documentation site also gains CLI, MCP and AI-agent integration guides and now generates contributor data during the build.

**🐞 Fixes**

* fix: render numeric `0` correctly in Breadcrumb separators, Card titles/extras/covers and Meta, FloatButton content, Segmented labels and Tag content; Form labels no longer treat `0` as empty either ([#789](https://github.com/antdv-next/antdv-next/pull/789), [#784](https://github.com/antdv-next/antdv-next/pull/784), #59117, #59079)
* fix(grid): remove stale alignment classes when responsive `align` / `justify` moves to an unmatched breakpoint or is cleared, instead of retaining an outdated layout state ([#781](https://github.com/antdv-next/antdv-next/pull/781), #59066)
* fix(checkbox): resolve `disabled` from Checkbox itself before Checkbox.Group and then the ConfigProvider global context, allowing local settings to override their parent correctly ([#788](https://github.com/antdv-next/antdv-next/pull/788), #59109)
* fix(table): preserve custom `keydown` handlers supplied through `onHeaderCell` on sortable headers while retaining built-in keyboard sorting ([#783](https://github.com/antdv-next/antdv-next/pull/783), #59078)
* fix(transfer): disable select-all when every visible search result is disabled, avoiding an actionable-looking control that cannot select anything ([#790](https://github.com/antdv-next/antdv-next/pull/790), #59121)
* fix(upload): release the temporary canvas after generating a GIF thumbnail so repeated previews do not accumulate unused canvas resources ([#791](https://github.com/antdv-next/antdv-next/pull/791), #59137)
* fix(select, auto-complete): stop exposing or forwarding the internal `onPopupVisibleChange` callback through DOM attrs; AutoComplete now emits `openChange` or the compatible `dropdownVisibleChange` according to the listener actually provided ([#792](https://github.com/antdv-next/antdv-next/pull/792), #59142)
* fix(tag): give CheckableTag.Group's component-level `classes` / `styles` priority over inherited ConfigProvider semantic config, so local customization is not overwritten globally ([#785](https://github.com/antdv-next/antdv-next/pull/785), #59087)
* fix(dropdown, menu): when a hover-triggered Dropdown contains a SubMenu, its root popup now closes normally after the pointer leaves the submenu popup directly for empty page space; also scope the inline-collapse padding-transition override to root menu items so other Menu modes retain their existing animation ([#793](https://github.com/antdv-next/antdv-next/issues/793), [#795](https://github.com/antdv-next/antdv-next/pull/795), #59085)
* fix(image): pass direction-aware icons into PreviewGroup's merged config so RTL navigation uses a right arrow for previous and a left arrow for next ([#796](https://github.com/antdv-next/antdv-next/pull/796), #59145)
* fix(steps): mark Steps panel arrows as decorative and hide them from assistive technology, preventing meaningless screen-reader announcements ([#787](https://github.com/antdv-next/antdv-next/pull/787), #59105)
* fix(alert): narrow ConfigProvider's global Alert `closable` option to the type actually supported at runtime, removing properties that were declared but ineffective ([#786](https://github.com/antdv-next/antdv-next/pull/786), #59100)

**📖 Documentation**

* docs: add bilingual guides for the CLI, MCP integration and using the component library with AI agents, together with the corresponding documentation navigation
* docs(site): generate static contributor JSON from the GitHub API during the documentation build for a more accurate and stable contributor list ([#779](https://github.com/antdv-next/antdv-next/pull/779))
* fix(docs): repair the broken interaction in the Listy drag-sorting demo and add regression coverage ([#770](https://github.com/antdv-next/antdv-next/pull/770))
* docs: remove nonexistent `update:open` event entries from the FloatButton, Modal and Tooltip documentation

**🧰 Infrastructure & Dependencies**

* chore(sync): advance ant-design upstream tracking to **6.6.2** at `621b63dff5`, porting the fixes applicable to the Vue implementation in this release
* chore(deps): upgrade `@v-c/menu` to 1.3.1 and `@v-c/trigger` to 1.1.1 to fix hover-triggered menu collapse behavior
* test(transfer): add regression coverage ensuring pagination remains on a valid page after the result set becomes empty ([#782](https://github.com/antdv-next/antdv-next/pull/782), #59074)

## V1.5.2

Release Date: 2026-08-21

This release advances the ant-design upstream sync through **6.6.1** and onward to `e216c46b1e`. It focuses on stability and accessibility: Form fixes rapid-validation layout shifts, vertical-layout offsets and conditional children being remounted; Table, Transfer, Anchor and Radio correct duplicate callbacks or interaction semantics; and Carousel, Modal, Notification and Upload gain localized accessible labels. Published packages now also include design-token metadata for direct consumption by theming tools.

**✨ Features**

* feat(build): ship `token.json` and `token-meta.json` under `dist/version`, with `antdv-next/version/token.json` and `antdv-next/version/token-meta.json` export paths for theme editors and design tools
* feat(carousel): localize the default previous/next arrow `aria-label` values through ConfigProvider locale instead of hard-coding English `prev` / `next` (#59014)

**🐞 Fixes**

* fix(form): retain the compensated bottom margin while validation errors switch rapidly, preventing form height fluctuation (#59008); preserve Form's `labelCol.offset` in vertical layout (#58981)
* fix(form): keep the FormItem child array shape stable so conditionally rendering a sibling no longer remounts form controls or loses their input and internal state ([#764](https://github.com/antdv-next/antdv-next/pull/764))
* fix(form, locale): correct placeholders in the number, string and array `min` validation messages (#58965)
* fix(table): avoid duplicate callbacks when a filter menu closes; preserve caller-controlled close and confirm semantics for custom `filterDropdown`; restore first-row radii when the header is hidden (#59023, #57035)
* fix(transfer): honor component-level `locale.remove` for one-way removal buttons; emit `onSearch` only once when clearing the search input (#58955, #59016)
* fix(upload): preserve files added while an asynchronous removal is pending; use localized `title` and `aria-label` values for preview, download and remove actions ([#724](https://github.com/antdv-next/antdv-next/pull/724), #58953)
* fix(radio): fire an option's own `onChange` before the group-level `change` when Radio.Group renders from `options` ([#716](https://github.com/antdv-next/antdv-next/pull/716))
* fix(anchor): avoid duplicate `change` emissions when `getCurrentAnchor` is provided while retaining reactive tracking inside the function (#58834)
* fix(menu): prevent Tooltip flashes when an inline menu collapses while hovered, remove icon jitter during collapse, and resolve the conflicting `SubMenuProps.title` type (#58865, #59018, [#759](https://github.com/antdv-next/antdv-next/pull/759))
* fix(color-picker): keep color selection draggable after clearing; apply trigger description text styling from `styles.description` instead of mistakenly reading `classes.description` (#58995)
* fix(float-button): keep the BackTop scroll-progress ring visible whenever the button is shown (#58982)
* fix(notification, modal): localize close-button names and pass the global locale to the static Notification API; restore the default `24px` bottom offset instead of mistakenly using the `4.5`-second default duration ([#756](https://github.com/antdv-next/antdv-next/pull/756), #58957)
* fix(collapse, date-picker): hide decorative collapse arrows and range separators from screen readers to prevent duplicate announcements ([#741](https://github.com/antdv-next/antdv-next/pull/741), [#740](https://github.com/antdv-next/antdv-next/pull/740))
* fix(tree): handle a node key of `0` correctly in DirectoryTree range selection ([#757](https://github.com/antdv-next/antdv-next/pull/757))
* fix(select): keep customized inputs aligned while hovering the clear button ([#727](https://github.com/antdv-next/antdv-next/pull/727))

**💄 Styles**

* fix(listy): improve virtual scrollbar track hover feedback (#58964)

**📖 Documentation**

* docs(listy): add a drag-sorting demo; add a Select multiple-fields search demo ([#768](https://github.com/antdv-next/antdv-next/pull/768))
* fix(docs): prevent demo edits from being reverted after lazy HTTP loading and isolate each demo's TypeScript / JavaScript toggle state ([#765](https://github.com/antdv-next/antdv-next/pull/765), [#766](https://github.com/antdv-next/antdv-next/pull/766))
* docs: sync upstream API tables and heading anchors, clarify Form label association, Alert accessibility and the Transfer locale default, and add a Qixi festival easter-egg page

**🧰 Infrastructure & Dependencies**

* chore(sync): sync ant-design **6.6.1** and subsequent changes through `e216c46b1e`
* chore(deps): upgrade `@v-c/select` to 1.2.4 and `@v-c/pagination` to 1.1.1
* build: generate the docs site's `antd.css` at build time instead of committing the generated asset; update tsdown external-dependency configuration for the newer API

## V1.5.1

Release Date: 2026-08-14

This release advances the ant-design upstream sync to **6.6.0** (`a5bbbf962d`, [#703](https://github.com/antdv-next/antdv-next/pull/703), [#710](https://github.com/antdv-next/antdv-next/pull/710)). Two main threads: the full 6.6.0 sync — `nativeElement` refs across ~20 components, Tree `scrollTo` auto-expand, Table expandable `forceRender`, a BackTop scroll-progress ring, global tooltip delays and input variant config via ConfigProvider — and a focused round of **Form fixes and enhancements**: rule resolution and duplicate-validation fixes, aria attributes, and render-function validation messages — `message` now accepts a render function, so displayed errors update reactively on locale switch without re-validating.

**✨ Features**

* feat: expose `nativeElement` refs on ~20 components — Avatar.Group, Badge.Ribbon, Breadcrumb, Calendar, Card.Grid, Card.Meta, Carousel, Descriptions, Divider, Empty, FloatButton.Group, QRCode, Result, Skeleton, Space.Compact, Spin, Splitter, Transfer and Watermark — with the ref types exported from the entry (#58627~#58667)
* feat(form): rule `message` accepts a render function `() => VueNode`; it is kept as-is through validation and only invoked while rendering the error, so any reactive state it reads (locale, i18n, ...) updates the displayed message without re-running validators; works with form-level and computed `rules` as well ([#714](https://github.com/antdv-next/antdv-next/pull/714))
* feat(tree): `scrollTo` supports `autoExpand`, add `Tree.useTree` and export `TreeInstance` / `UseTreeConfig` (#58841)
* feat(table): support `forceRender` for expandable rows (#58860)
* feat(float-button): BackTop gains `showProgress`, rendering scroll progress as a ring (#58894)
* feat(pagination): add `components.sizeChanger` to customize the size changer (#58831)
* feat(mentions): support `popupRender` to customize the dropdown (#58582)
* feat(input): ConfigProvider variant config supports the `inputSearch` / `inputPassword` / `otp` subcomponents, each resolving its own config first (#58784)
* feat(tooltip, popover, popconfirm): `mouseEnterDelay` / `mouseLeaveDelay` configurable globally via ConfigProvider (#58892)
* feat(theme): add the `focusOutline` seed token for shared focus styles, honored by Input, Select, Rate, Splitter and Steps; Alert gains a `borderRadius` component token (#58647, #58708, #57765)
* feat(image): preview supports `wheel` to control mouse-wheel zoom (`@v-c/image@1.1.0`, #58728)
* feat(border-beam): add `count` to configure the number of beams, evenly distributed (#58691)
* feat(locale): add Albanian `sq_AL`; refine Traditional Chinese terminology and use Taiwan week wording in DatePicker (#58618, #58947, #58951)

**🐞 Fixes**

* fix(form): rules combining `required` and `type` no longer run type validation twice; FormItem `required` no longer derives a validation rule and only drives the required mark, aligning with antd
* fix(form): function rules resolve with the form instance as argument and are re-resolved on every validation, so they can read the latest external state
* fix(form): form controls now carry `aria-required` and link help and error text via `aria-describedby`
* fix(table): an explicitly placed `Table.EXPAND_COLUMN` no longer loses its identity through `ref()` / `reactive()` proxies, removing the phantom empty column (`@v-c/table@1.2.0`)
* fix(tree-select): preserve the selection state of disabled child nodes (`@v-c/tree-select@1.1.2`)
* fix(select): the clear icon is reachable by keyboard (`@v-c/select@1.2.1`)
* fix(virtual-list): `scrollTo({ key })` resolves against the latest data and retries after a data update (`@v-c/virtual-list@1.1.1`)
* fix(carousel): keep the current slide when children are added instead of resetting to the first (#58845)
* fix(drawer): support a disabled close button (#58853)
* fix: correct semantic style priority — ConfigProvider's root `style` now sits between context styles and component styles across 20+ components including Badge, Calendar, ColorPicker, DatePicker, Drawer, Dropdown and Modal; also fixes Divider spreading the whole semantic styles object onto its root, Masonry dropping component-level `styles.root`, and the message Holder merge order (#58550, #58564)
* fix(config-provider): the `inputSearch` component config previously never reached the context and was silently dead; it now applies
* fix(typography): restore the interactive ellipsis tooltip — hovering the popup no longer dismisses it (#58661, #58722)
* fix(button): align loading icon styles, dropping the redundant centering and block declarations (#58712)
* fix(types): export the missing `UploadRef`, `StatisticRef` and `SliderRef` types (#58700, #58798)
* fix(site): harden mainland China detection for the docs site switch

**💄 Styles**

* fix(select, table, tree): virtual scrollbars gain `cursor: pointer` and hover feedback (#58658, #58679)

**📖 Documentation**

* docs: add the design system documentation ([#707](https://github.com/antdv-next/antdv-next/pull/707)) and refresh the getting-started guide
* feat(docs): support multi-file demo tabs in the code panel
* docs: add demos for Avatar `overflowInFinal`, reactive Form validation messages and Tabs `more.popupRender`; document the Image preview `wheel` prop

**🧰 Dependencies**

* chore(sync): sync ant-design **6.6.0** upstream changes ([#703](https://github.com/antdv-next/antdv-next/pull/703), [#710](https://github.com/antdv-next/antdv-next/pull/710))
* chore(deps): upgrade `@v-c/virtual-list@1.1.1`, `@v-c/tree@1.2.0`, `@v-c/select@1.2.1`, `@v-c/tree-select@1.1.2`, `@v-c/table@1.2.0`, `@v-c/image@1.1.0`
* refactor: Button's delayed loading, Slider's tooltip toggle, Upload's progress reveal and Typography's copy feedback all move onto the shared `useDelayState` (#58690)

## V1.5.0

Release Date: 2026-08-07

This release advances the ant-design upstream sync to **6.5.4** (`5ade9944d6`) and introduces the experimental **Listy** virtual-list component. Listy targets long and grouped lists with virtual scrolling, sticky group headers, semantic styling and imperative scrolling, while BorderBeam gains controls for animation duration, beam width and beam size. It also fixes Layout Sider custom triggers, controlled Segmented values, invalid Checkbox options, reduced-motion behavior in BackTop and more.

**✨ Features**

* feat(listy): add the experimental Listy component with standard and virtual lists, grouped data and sticky headers, infinite-loading scenarios, semantic `classes` / `styles`, and a `scrollTo` API for scrolling to a position, item or group ([#670](https://github.com/antdv-next/antdv-next/pull/670))
* feat(border-beam): add `duration`, `lineWidth` and `size` to control animation duration, beam width and beam size respectively; add demos for these options and custom containers

**🐞 Fixes**

* fix(layout): support both a `trigger` prop and slot on Layout Sider; restore the default trigger when neither is supplied, and allow an explicit `null` to hide it
* fix(segmented): in controlled mode, keep the selected item on the controlled value when the consumer does not update `value` after `change`, instead of incorrectly switching to the clicked item; upgrade the primitive to `@v-c/segmented@1.0.4`
* fix(alert): an object-valued `closable` now enables closing even when it does not provide `closeIcon`
* fix(checkbox): Checkbox Group ignores `null` / `undefined` options and options without a valid `value`, avoiding invalid checkbox items
* fix(float-button): BackTop jumps to the top without animation when the user enables `prefers-reduced-motion`; the shared `scrollTo` utility now also supports zero-duration scrolling and cancellation of unfinished animations
* fix(app): with CSS variables and `component={false}`, only warn when root classes or styles would actually be dropped (#58876)
* fix(border-beam): fall back to default border information when `getComputedStyle` throws on the host element, preventing BorderBeam from breaking the component tree
* fix(types): correct the DatePicker semantic return value and Tour `actionsRender` declarations to match the actual component-level APIs

**📖 Documentation**

* docs(listy): add Chinese and English component docs with demos for basic usage, virtual scrolling, grouping, imperative scrolling, rich content, infinite loading and semantic styling
* perf(docs): load component demo source only when the code panel is expanded, so the browser no longer parses every demo's source and highlighted output during page initialization; development HMR remains supported and loaded source is reused across collapse and re-expand

**🧰 Dependencies**

* chore(sync): sync upstream changes from ant-design **6.5.4**
* chore(deps): add `@v-c/listy@1.0.2` and upgrade `@v-c/picker` to 1.3.2 ([#684](https://github.com/antdv-next/antdv-next/pull/684)), `@v-c/segmented` to 1.0.4 and `@v-c/table` to 1.1.9

## V1.4.6

Release Date: 2026-08-03

This release advances the ant-design sync from **6.5.1** all the way past **6.5.3** (`49c4a03cc9`) and upgrades all twelve `@v-c/*` primitives ([#668](https://github.com/antdv-next/antdv-next/pull/668), [#678](https://github.com/antdv-next/antdv-next/pull/678), [#681](https://github.com/antdv-next/antdv-next/pull/681)).

Two threads are worth calling out. The first is the **RangePicker interaction refactor**: upstream fixed "an unconfirmed range must not be submitted on blur" inside `@rc-component/picker`, so we rewrote the whole interaction state machine in `@v-c/picker@1.3.0`, which lands here with the dependency bump. The second is the chain of adjustments that followed **turning the clear affordance from a `<span>` into a `<button>`** — the browser's default control chrome had to be reset, the button had to become visible and outlined under keyboard focus, and a suffix holding focus must not be hidden. antd has not caught up here yet (its `rc-select` still renders a non-focusable `<span>`), so this repo carries the accessibility work first.

**🐞 Fixes**

* fix(date-picker): blur no longer submits an unconfirmed partial range when using `showTime` with `allowEmpty`. Comes from the RangePicker interaction-flow refactor in `@v-c/picker@1.3.0`, where every interaction is resolved into a single action before anything executes, so event sources no longer submit or reset values on their own ([#681](https://github.com/antdv-next/antdv-next/pull/681), #58803)
* fix(slider): `onFocus` / `onBlur` no longer fire more than once. Vue's `cloneVNode` merges `on*` props into an array and invokes each one — React's `cloneElement` overwrites — so an explicit dispatch on top of that duplicated the callback. The two paths are also asymmetric: `@v-c/slider`'s `Handle` declares `onFocus` as a prop but never `onBlur` ([#681](https://github.com/antdv-next/antdv-next/pull/681), #58711)
* fix(table): selecting all data no longer picks up disabled rows on other pages. It relied on `checkboxPropsMap`, which only covers the current page, so records elsewhere had no `disabled` entry and read as selectable ([#681](https://github.com/antdv-next/antdv-next/pull/681), #58843)
* fix(table): keep `dataIndex` accessible on the columns union ([#673](https://github.com/antdv-next/antdv-next/pull/673))
* fix(transfer): deselect-all is correct while filtering. It compared key counts, but filtering narrows the keys to the visible items, so a fully-checked list read as unchecked ([#681](https://github.com/antdv-next/antdv-next/pull/681), #58844)
* fix(transfer): preserve the disabled state of custom actions ([#668](https://github.com/antdv-next/antdv-next/pull/668), #58718)
* fix(input): `Input.OTP` no longer renders the original value when `mask` is a string — the mask overlay was effectively doing nothing — and an explicitly supplied `type` now wins over the mask-derived one ([#681](https://github.com/antdv-next/antdv-next/pull/681), #58805, #58835)
* fix(input): hide the `Input.TextArea` resize handle on touch devices ([#681](https://github.com/antdv-next/antdv-next/pull/681), #58812)
* fix(select): suffix icons and selected content no longer overlap the clear icon under custom theme colours ([#681](https://github.com/antdv-next/antdv-next/pull/681), #58581)
* fix(select): the clear button is reachable by keyboard — visible and outlined on focus, and a custom suffix holding focus is no longer hidden. The clear affordance is a focusable `<button>` now, and `pointer-events: none` does not take it out of the tab order ([#681](https://github.com/antdv-next/antdv-next/pull/681))
* fix(auto-complete): the disabled text colour now reaches the input — it has to be set through the CSS variable rather than `color`, which never reaches a customized input ([#681](https://github.com/antdv-next/antdv-next/pull/681), #58838)
* fix(spin): a standalone `Spin` nested inside another one is no longer pulled out of flow by the outer centring styles ([#681](https://github.com/antdv-next/antdv-next/pull/681), #58801)
* fix(typography): the editable textarea's font size now matches the content being edited ([#681](https://github.com/antdv-next/antdv-next/pull/681), #58551)
* fix(upload): default download links open with `noopener`, so newly opened tabs can no longer reach the opener page ([#681](https://github.com/antdv-next/antdv-next/pull/681), #58817)

**💄 Styles**

* fix(date-picker, select): reset the browser's default button chrome on the clear icon. It is a `<button>` now, so without the reset its grey background, border, padding and own font showed through ([#681](https://github.com/antdv-next/antdv-next/pull/681), #58403)
* fix: bare `<svg>` icons from third-party libraries now sit vertically centred with their labels in Tabs, Segmented, Breadcrumb, Collapse and Tag. An `<svg>` has no baseline of its own, so it is aligned by its bottom margin edge and rides above the text; `display: inline-block` additionally keeps it aligned under a reset that forces `svg { display: block }`, such as Tailwind Preflight ([#681](https://github.com/antdv-next/antdv-next/pull/681), #58847, #58862, #58868, #58869, #58870; Tag via [#668](https://github.com/antdv-next/antdv-next/pull/668), #58723)
* fix(style): complete the Icon base styles when `theme.zeroRuntime` or CSS layers are enabled ([#678](https://github.com/antdv-next/antdv-next/pull/678), #58763)
* fix(style): respect the `lineType` token in Button, ColorPicker, Select and Space borders ([#668](https://github.com/antdv-next/antdv-next/pull/668), #58755)
* fix(tree): respect the `margin-inline-start` design token in `showLine` ([#668](https://github.com/antdv-next/antdv-next/pull/668), #58745)
* fix(table): preserve the nested table's top border inside custom content ([#668](https://github.com/antdv-next/antdv-next/pull/668), #58746)

**📖 Documentation**

* docs(faq): note that in-DOM template lowercasing breaks camelCase slots on CDN ([#671](https://github.com/antdv-next/antdv-next/pull/671))
* feat(docs): supplement the Upload demo
* docs: add a Collapse panel-icon demo rendered through the `labelRender` slot, covering third-party bare `<svg>` icons ([#681](https://github.com/antdv-next/antdv-next/pull/681))
* docs: fix the English introduction and release blog links

**🧰 Infrastructure**

* chore: upgrade all twelve `@v-c/*` dependencies — util 1.1.0, trigger 1.1.0, tooltip 1.1.0, menu 1.3.0, dropdown 1.0.5, select 1.2.0, tabs 1.3.0, mentions 1.2.0, input-number 1.0.7, tree 1.1.3, pagination 1.1.0, picker 1.3.0 ([#681](https://github.com/antdv-next/antdv-next/pull/681))
* test: regenerate snapshots in a UTC+8 timezone. Some had absorbed the generating machine's timezone and reported spurious failures elsewhere ([#681](https://github.com/antdv-next/antdv-next/pull/681))

## V1.4.5

Release Date: 2026-07-21

Hotfix for the browser (CDN) bundles shipped in 1.4.4. The UMD/ESM builds referenced `process.env.NODE_ENV`, which does not exist in the browser, so loading `dist/antd.js` from unpkg/jsdelivr threw `ReferenceError: process is not defined` and the whole bundle failed. Fixing that surfaced a second problem: `app.use(window.antd)` never registered any components because the plugin's `install` was nested one level deeper on the global.

**🐞 Fixes**

* fix(build): define `process.env.NODE_ENV` in the browser-facing bundles (`antd.js`, `antd.esm.js`, `antd-with-locales.js`, `antd-with-locales.esm.js`) so they no longer reference the missing `process` global. The bundler entry (`dist/index.js`) is left untouched so tree-shaking consumers keep their own dev/prod branches ([#667](https://github.com/antdv-next/antdv-next/pull/667), fixes [#666](https://github.com/antdv-next/antdv-next/issues/666))
* fix(build): expose `install` / `setPrefix` as named exports so the UMD/ESM global (`window.antd`) carries `install` at the top level; `app.use(window.antd)` now registers all components directly, without reaching for `window.antd.default` ([#667](https://github.com/antdv-next/antdv-next/pull/667))

**🧰 Infrastructure**

* build: add a post-build check that fails the build if any browser bundle references the `process` global unguarded, preventing this regression from shipping again ([#667](https://github.com/antdv-next/antdv-next/pull/667))

## V1.4.4

Release Date: 2026-07-20

This release advances the ant-design upstream sync past **6.5.1** to `78c3d84619` ([#658](https://github.com/antdv-next/antdv-next/pull/658), [#664](https://github.com/antdv-next/antdv-next/pull/664)). Its main theme is **APIs that were declared and documented but never actually wired up**: Form `getFieldInstance` always returned `undefined`, Timeline's three render props were ignored, and Tree's `rootStyle` was silently discarded. It also makes the style and token build scripts read component sources directly instead of bundled output.

**🐞 Fixes**

* fix(form): `getFieldInstance(name)` now returns the rendered control instance instead of always returning `undefined`. The registry key no longer goes through `getFieldId`, so lookups work whether or not the Form declares a `name`, and `focusField` now prefers the control's own `focus()` before falling back to the DOM node ([#665](https://github.com/antdv-next/antdv-next/pull/665), fixes [#663](https://github.com/antdv-next/antdv-next/issues/663))
* fix(timeline): wire up the `dotRender` / `labelRender` / `contentRender` props and slots — they were declared and documented but ignored by `useItems`, and leaked into the Steps pass-through. Slot results are normalized so a conditional slot that renders nothing correctly falls back to the item's `icon` / `title` / `content` ([#656](https://github.com/antdv-next/antdv-next/pull/656), fixes [#653](https://github.com/antdv-next/antdv-next/issues/653))
* fix(tabs): `labelRender` / `contentRender` now infer their item type from `items` instead of hard-coding `TabItem`, and `InstanceType<typeof Tabs>` keeps the exposed `TabsRef` ([#661](https://github.com/antdv-next/antdv-next/pull/661), fixes [#660](https://github.com/antdv-next/antdv-next/issues/660))
* fix(tree): restore `rootStyle` compatibility — it was inherited from the underlying props but silently overwritten by the semantic root style, making it a no-op. It now works again and is deprecated in favour of `styles.root` (#58709)
* fix(input): a custom Search `enterButton` now syncs `disabled` with the form context, and a `loading` supplied on the custom Button is no longer overwritten (#58726)
* fix(grid): support zero `flex` values — `:flex="0"` and responsive `:xs="{ flex: 0 }"` were dropped by a truthiness check (#58719)
* fix(tag): closing a link tag no longer triggers navigation (#58720)
* fix(splitter): correct percentage-based ARIA value ranges (#58702)
* fix(style): respect the `lineWidth` / `lineType` border tokens in Typography, Tree, Collapse and Layout instead of hardcoding `1px solid`; the rendered CSS is unchanged at the default theme and only differs once those tokens are customized (#58740, #58741, #58742, #58743)
* fix(segmented, radio): drop downstream-only `prefers-reduced-motion` styles that upstream never had, restoring parity with the React sources ([#654](https://github.com/antdv-next/antdv-next/pull/654))
* fix(wave): avoid touching global `window` in the `attachListener` watch callback, which runs on Vue's async scheduler and could fire after the environment is torn down ([#662](https://github.com/antdv-next/antdv-next/pull/662))

**📖 Docs**

* docs(timeline): add a `dotRender` demo ([#656](https://github.com/antdv-next/antdv-next/pull/656))
* docs(input-number): add a feedback suffix debug demo (#58703)
* docs(anchor): correct the `offsetTop` default value (#58710)
* docs(select): preserve the typed search text in the remote users demo (#58736)
* docs(table): fix the English API links ([#657](https://github.com/antdv-next/antdv-next/pull/657))

**🧰 Infrastructure**

* refactor(build): `build:style` and `build:token-statistic` now load component sources through a vite SSR runner instead of importing `dist/components.js`, so a stale build can no longer produce outdated CSS or token statistics. Both outputs were verified identical to the dist-based runs ([#654](https://github.com/antdv-next/antdv-next/pull/654))

## V1.4.3

Release Date: 2026-07-15

Hotfix for a style regression introduced in 1.4.2 while syncing upstream [ant-design#58685](https://github.com/ant-design/ant-design/pull/58685): after `genNoMotionStyle` expanded to `&::before / &::after`, six call sites that already live inside pseudo-element selectors produced invalid double pseudo-element selectors such as `.ant-border-beam::before::before` — browsers silently drop these rules (so `prefers-reduced-motion` never took effect there), and lightningcss-based static CSS minification fails the build outright.

**🐞 Fixes**

* fix(style): add a flat `genNoMotionRawStyle` variant and use it at the six pseudo-element call sites in Switch / Segmented / Radio / Checkbox / BorderBeam, removing the invalid `::before::before` selectors and restoring `prefers-reduced-motion` behavior there ([#651](https://github.com/antdv-next/antdv-next/pull/651))

**🧰 Infrastructure**

* ci: bump node to 24 in GitHub Actions workflows
* chore: regenerate the static style output

## V1.4.2

Release Date: 2026-07-14

This release advances the ant-design upstream sync to **6.5.1** ([#644](https://github.com/antdv-next/antdv-next/pull/644), [#647](https://github.com/antdv-next/antdv-next/pull/647), [#650](https://github.com/antdv-next/antdv-next/pull/650)) and focuses on **TypeScript type infrastructure** (generic constructor exports, type inference in `h()` usage). It also fixes a batch of component issues — Switch label centering and bare attribute parsing, AutoComplete filled background stacking, Modal lazy rendering — and upgrades `@v-c/table` 1.1.8, `@v-c/util` 1.0.21 and other dependencies.

**✨ Features**

* feat(types): export generic constructor types for Transfer / Cascader / TreeSelect / Segmented, enabling full generic inference in `h()` and TSX
* feat(ecosystem): add the antdv-next-tiptap rich-text editor to the Awesome page

**🐞 Fixes**

* fix(switch): center label content with flex instead of aligning it to the text baseline, fixing the upward offset of icon content (#58672)
* fix(switch, checkbox): bare `checked` / `default-checked` template attributes now correctly resolve to `true` (previously parsed as an empty string and rendered unchecked)
* fix(input): prevent the Search button focus outline from being covered by adjacent elements (#58615)
* fix(auto-complete): avoid duplicate filled background on custom input components (#58669)
* fix(motion): `prefers-reduced-motion` now also disables transitions/animations on `::before` / `::after` pseudo elements (#58685)
* fix(modal): keep default slot rendering lazy while loading; apply `styles.body` of Modal methods to the content
* fix(pagination): keep the size changer width inside Form.Item
* fix(button): align icons inside Card extra
* fix(descriptions): restore view width in shrink-to-fit containers
* fix(date-picker): expose `nativeElement` as an element instead of a function
* fix(config-provider): component-level `classes` / `styles` config is no longer silently inferred as `any` ([#642](https://github.com/antdv-next/antdv-next/pull/642)); force `zeroRuntime` when the cssinjs layer is enabled
* fix(locale): complete missing locale fields
* fix(types): fix lost contextual callback types in `h()` usage, unresolvable `h(Table, props)`, and clean up remaining type errors in component sources
* fix(deps): bump `@v-c/util` to 1.0.21, fixing Select dropdown misalignment inside Space.Compact under vue 3.5.39
* build: externalize `@vueuse/core` to silence rolldown build warnings

**📖 Docs**

* docs(layout): add a "Collapsible overlay" demo (#58566)
* docs(grid): document the semantic difference between number and string values of Col `flex` (#58624)
* docs(border-beam): add a "Show on hover" demo (#58683)
* docs(auto-complete): add a filled custom input debug demo (#58669)
* docs(table): add an auto-height demo, a performance troubleshooting FAQ (Vue DevTools), `change` event typing examples, and more
* docs(notification): add a fixed-width usage FAQ
* docs(site): add an "All" filter to icon search; add Serene / Dashboard preview themes; align component overview card hover with ant-design

**🧰 Dependencies**

* chore(deps): bump `@v-c/table` ^1.1.8, `@v-c/virtual-list` ^1.1.0, `@v-c/mentions` ^1.1.2, `@v-c/util` ^1.0.21, `@antdv-next/happy-work-theme` 1.0.1

## V1.4.1

Release Date: 2026-07-02

This release mainly fixes **vue 3.5.39 compatibility issues** ([vuejs/core#14985](https://github.com/vuejs/core/pull/14985) changed when function refs are invoked): overlay components (Tooltip/Popover/Popconfirm/Dropdown) mis-positioning and dropping the first-open animation, message/notification notices stacking on top of each other, and Masonry layout breakage. It also adds a component meta block to the component doc pages and refines the icon overview.

**🐞 Fixes**

* fix: fix overlay components mis-positioning / losing the first-open animation under the vue 3.5.39 production build (Tooltip / Popover / Popconfirm / Dropdown) — via `@v-c/trigger` 1.0.18 (#623)
* fix: fix **message / notification notices stacking** on top of each other under vue 3.5.39 (first-frame height measurement failed) — via `@v-c/notification` 2.0.2 (#623)
* fix(masonry): fix Masonry layout breakage caused by failed item height measurement under vue 3.5.39; resolve via `createElementRef` (#623)
* fix(deps): add `@v-c/notification` to overrides to drop the stale version left in the lockfile

**📖 Docs**

* docs: add a component meta block (import / feedback / docs / version) to component doc pages, aligning with ant-design
* docs(icon): categorize the newly added AI / brand icons under the brand group, tag them as "added in 1.4.0", and surface them first

**🧪 Tests**

* test(drawer): add a regression test for Watermark inheritance inside Drawer (vue 3.5.39)

**🧰 Dependencies**

* chore(deps): bump vue to `^3.5.39`; `@v-c/trigger` 1.0.18, `@v-c/notification` 2.0.2, `@v-c/util` 1.0.20 and related toolchain deps

## V1.4.0

Release Date: 2026-06-30

This release advances the ant-design upstream sync to **6.5.0**, bringing a batch of new features and semantic capabilities: **Modal `scrollLock`**, **Dropdown left/right placements**, **Steps `maxCount` collapsing**, **Slider per-handle disabling (`boolean[]` in Range mode)**, **DatePicker/RangePicker `clear` event**, **Watermark per-line fonts**, **Layout Sider semantic `classes`/`styles`** and **Tabs `body` semantic structure**; it also unifies the **root semantic style priority** across 30+ components. Multiple upstream fixes are synced as well, and the `@v-c` chain is upgraded (picker 1.2.0 / select 1.1.3 / tabs 1.2.1).

**✨ Features**

* feat: sync ant-design upstream changes (6.4.5 → 6.5.0) — [#621](https://github.com/antdv-next/antdv-next/pull/621)
* feat(modal): add `scrollLock` to control body scroll lock while open (#58256)
* feat(dropdown): support `left`/`right` placements (#58437)
* feat(steps): add `maxCount` collapse mode for dense step items (#57987)
* feat(slider): support disabling individual handles via `boolean[]` in Range mode (#57982)
* feat(date-picker): emit `clear` when the clear button is clicked (#58403)
* feat(watermark): `content` supports per-line font styles for multi-line watermarks (#57886)
* feat(layout): support semantic `classes`/`styles` (`root`/`body`) for Sider (#57938)
* feat(tabs): sync `body`/`content` semantic DOM rename and the `body` semantic (#58521)
* feat(collapse): support size padding tokens for header/content (#58436)
* feat(badge): allow removing the native title via `title` `null`/`false` (#58209)
* feat(input): support `tabIndex` for the Password visibility toggle (#58458)
* feat(config-provider): support Form `labelWrap` configuration (#58035)
* feat(config-provider): pass `theme.zeroRuntime` to the icon context (#58517)
* feat: unify root semantic style priority across 30+ components (#58474)

**🐞 Fixes**

* fix(form): restore `Form.Item` `help={false}` behavior (#58558)
* fix(table): honor `defaultSortOrder` on responsive columns (#58008)
* fix(table): keep the sticky header top border and drop the extra fixed-right line in bordered mode (#58451 #58516)
* fix(table): support forwarding aria attributes through `getCheckboxProps` (#58275)
* fix(input,select): add a focus outline for borderless inputs (#58250)
* fix(input): align the Search button height and the compact small control height (#58411 #58525)
* fix(select): refine single-mode open-state labelRender dimming; do not create disabled tags; numeric popup width (#58288 #58518 #58511)
* fix(float-button): prevent a disabled `FloatButton.Group` from opening the hover menu (#58513)
* fix(alert): fix the CSS specificity for icon vertical alignment with description (#57915)
* fix(upload): switch default file/picture icons from TwoTone to Outlined, aligning with upstream (#58497)
* fix(config-provider): forward collapse/otp/anchor/splitter component config
* fix(layout): pass the effective collapsed state to Sider semantic callbacks
* fix(watermark): keep the default 120×64 size for empty content to avoid a 0×0 draw error
* fix(locale): correct ja-JP Typography expand/collapse labels (#58563)

**🧪 Tests**

* test(menu): cover `itemData` in click/select/deselect callbacks (#58197)
* test: add cross-component tests for root semantic style priority

**🧰 Dependencies**

* chore(deps): upgrade `@antdv-next/icons` to 1.1.1 (new icons + `zeroRuntime` support to skip runtime style injection)
* chore(deps): upgrade the `@v-c` chain — picker 1.2.0 / select 1.1.3 / tabs 1.2.1

## V1.3.7

Release Date: 2026-06-25

This release advances the ant-design upstream sync to **6.4.5** and backfills the missing fixes (#58234 / #58214 / #58314 / #58371 / #58339), makes **Tabs panes mount lazily**, fixes **Pagination not emitting the update event in some scenarios** and **Table overriding the consumer's `components.header.table` when merging aria props**, and upgrades the `@v-c` chain (table 1.1.6 cell memo, virtual-list 1.0.9 height perf) for better performance.

**🐞 Fixes**

* fix: sync ant-design upstream changes (6.4.4 → 6.4.5) — [#613](https://github.com/antdv-next/antdv-next/pull/613)
* fix(tabs): lazily mount panes via `@v-c/tabs` 1.1.1 — [#612](https://github.com/antdv-next/antdv-next/pull/612)
* fix(pagination): some scenarios did not trigger the update event
* fix(table): preserve the consumer's `components.header.table` when merging aria props
* fix: sync ant-design upstream fixes (#58234 #58214 #58314 #58371 #58339)
* docs(locale): fill missing nb_NO (Norwegian) keys (#58439)

**🔧 Types**

* refactor(table): add a typed contract to HeaderTable

**🧪 Tests**

* test: reduce spurious deprecation warnings in demos and tests
* test: update snapshots

**🧰 Dependencies**

* chore(deps): upgrade the `@v-c` chain — table 1.1.6 (cell memo) + virtual-list 1.0.9 (height perf) — [#609](https://github.com/antdv-next/antdv-next/pull/609)
* chore: upgrade dependencies

## V1.3.6

Release Date: 2026-06-18

This release fixes **Segmented rendering an empty icon node for options without an icon**, **Dropdown not forwarding `menu`'s `classes` / `styles` / `rootClass`** and **Input emitting a duplicate `class` attribute**, relaxes the Form form-level `rules` type to a recursive `RulesMap`, and refines the DirectoryTree typing while bumping dependencies.

**🐞 Fixes**

* fix(segmented): no longer render an empty `.ant-segmented-item-icon` node for options without an `icon`, aligning with React ant-design (#600) — [#601](https://github.com/antdv-next/antdv-next/pull/601)
* fix(dropdown): forward `menu`'s `classes` / `styles` / `rootClass` to the overlay Menu instead of having them overridden by the explicit semantic classes (#599) — [#601](https://github.com/antdv-next/antdv-next/pull/601)
* fix(input): fix the duplicate `class` attribute

**🔧 Types**

* refactor(form): relax the form-level `rules` type to a recursive `RulesMap` so nested (`{ user: { email: [...] } }`) and indexed (`{ list: { 0: [...] } }`) configs type-check without casts — [#601](https://github.com/antdv-next/antdv-next/pull/601)
* perf(tree): refine DirectoryTree typing

**🧪 Tests**

* test: update Space and Transfer snapshots

**🧰 Dependencies**

* chore: upgrade dependencies

## V1.3.5

Release Date: 2026-06-13

This release fixes **Form.Item triggering a no-op meta update with a fresh meta object on every focus/blur, re-rendering its child** — combined with inline object props (e.g. `:show-time`) this reset DatePicker's in-panel draft selection, making the OK confirm impossible inside a-form-item — and bumps `@v-c/picker` for the companion fix.

**🐞 Fixes**

* fix(form): skip no-op meta updates to avoid re-rendering FormItem children (fixes DatePicker in-panel draft selection being reset inside a-form-item) — [#597](https://github.com/antdv-next/antdv-next/pull/597)

**🧰 Dependencies**

* chore(deps): bump `@v-c/picker` to ^1.1.3 for the companion fix where a parent re-render passing equivalent-but-new props reset the draft selection (antdv-next #597)
* chore: update the docs-site css

## V1.3.4

Release Date: 2026-06-12

This release advances the ant-design upstream sync to **6.4.4 (`b32376a31b`)** — back-fills every fix and companion test missed from the 6.4.4 changelog, **adds a "Global Config" column to every component API doc** and simplifies the ConfigProvider component-config section. It also introduces the **Form `useForm` / `useFormInstance`** hooks, fixes **popup misplacement under transformed ancestors** and the **Enter key mis-selecting on dropdown open in Select**, and bumps the `@v-c/*` dependencies to their released sync versions.

**✨ Features**

* feat(form): add `useForm` / `useFormInstance` hooks and align `validateFields` options with rc-field-form — [#586](https://github.com/antdv-next/antdv-next/pull/586)

**🐞 Fixes**

* fix(trigger): fix popup misplacement when an ancestor has a transform, and bump `@v-c` deps (dialog@1.2.0 / menu@1.2.0 / pagination@1.0.1 / picker@1.1.2 / select@1.1.1 / table@1.1.4); select@1.1.1 fixes the Enter key mis-selecting the first option right as the dropdown opens (#594) — [#595](https://github.com/antdv-next/antdv-next/pull/595)
* fix(slider): prevent text selection on adjacent content when dragging the handle in Safari (antd #58024) — [#596](https://github.com/antdv-next/antdv-next/pull/596)
* fix(splitter): show the collapse bar when the collapse button is keyboard-focused and support keyboard collapsing (antd #58060) — [#596](https://github.com/antdv-next/antdv-next/pull/596)
* fix(upload): consume the global `progress` config from ConfigProvider and keep the default progress style when unset (antd #58126) — [#596](https://github.com/antdv-next/antdv-next/pull/596)
* fix(notification): skip rendering the title node when `title` is empty so the close button no longer overlaps the description (antd #58096) — [#596](https://github.com/antdv-next/antdv-next/pull/596)
* fix(collapse): align with antd v6 so `expandIconPlacement` takes effect — [#592](https://github.com/antdv-next/antdv-next/pull/592)
* fix(modal): bump `@v-c/dialog` to 1.1.1 to fix `forceRender` — [#582](https://github.com/antdv-next/antdv-next/pull/582)
* fix(descriptions): fix label styles not applied in non-bordered mode — [#580](https://github.com/antdv-next/antdv-next/pull/580)
* fix(popconfirm): fix the `confirm` prop value not rendering — [#577](https://github.com/antdv-next/antdv-next/pull/577)
* fix(menu): bump `@v-c/menu` to 1.1.3 to fix large-menu toggle jank, with regression tests — [#587](https://github.com/antdv-next/antdv-next/pull/587) / [#589](https://github.com/antdv-next/antdv-next/pull/589)
* fix(menu): keep the collapsed menu icon aligned before the collapse animation plays (antd #58271)
* fix(radio): fix vertical Radio.Group button radius and adjacent borders (antd #58317)
* fix(tour): keep the previous-button hover text readable in primary mode (antd #58311)
* fix(auto-complete): restrict the `showSearch` type to prevent unsupported Select props leaking (antd #58104)
* fix(popover, popconfirm): keep rendering when `title` or `content` is the number `0` (antd #58296)
* fix(icon): keep the spin animation working with multiple `iconPrefixCls` (antd #58253)
* fix(locale): align `en_GB` texts with `en_US` (antd #58224)
* fix(calendar): align lunar demo selected and panel month colors, and fix year selection
* fix(docs): hide debug demo anchors in production

**💄 Styles**

* style: deepen the `boxShadowTertiary` shadow for better visibility on light backgrounds, affecting Card / Tour / Segmented (antd #58205)

**🧪 Tests**

* test: back-fill upstream companion tests for the Descriptions responsive `column` cascade, ColorPicker / Tag keyboard accessibility and Transfer root attribute passthrough (antd #58058 / #58040 / #58067 / #58166) — [#596](https://github.com/antdv-next/antdv-next/pull/596)
* test(tree-select): align focus tests with the `focusin` event semantics — [#595](https://github.com/antdv-next/antdv-next/pull/595)

**📝 Documentation**

* docs: add a "Global Config" column to every component API table marking props configurable via the ConfigProvider component config, and simplify the ConfigProvider component-config section into a key list (antd #58265 / #58290 / #58278) — [#596](https://github.com/antdv-next/antdv-next/pull/596)
* docs(form): demonstrate nested name-path field entries in the `global-state` demo (antd #58327) — [#596](https://github.com/antdv-next/antdv-next/pull/596)
* docs(date-picker): switch the basic demo to Flex layout (antd #58320) — [#596](https://github.com/antdv-next/antdv-next/pull/596)
* docs(progress): fix grammar in the `steps` description (antd #58325) — [#596](https://github.com/antdv-next/antdv-next/pull/596)
* docs: sync upstream doc and demo updates, and polish the docs-site page-turning navigation

## V1.3.3

Release Date: 2026-06-03

This release **syncs the ant-design 6.4.3 → 8b5c356f fix/feat batch into the main package** — Tooltip / Popover arrow drop-shadow, Checkbox / Modal / Result / Popconfirm / Select / DatePicker / Empty styles, Transfer / Tree / Table / Descriptions / Tabs behavior, and locale additions — **bumps the `@v-c/*` dependencies to their released sync versions**, fixes a **Menu `itemData` DOM leak**, and introduces a **debug-demo mechanism for the docs site** (visible in development, hidden in production).

**✨ Features**

* feat(docs): hide debug demos in the production build and give debug demos a purple border — [#568](https://github.com/antdv-next/antdv-next/pull/568)

**🐞 Fixes**

* fix(tooltip, popover): use drop-shadow for the arrow so it no longer stacks with the container shadow (antd #57988) — [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(checkbox): avoid lingering hover border style on touch devices (antd #58085) — [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(modal): correct footer button alignment when `confirmLoading` is true (antd #58120) — [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(result, popconfirm): correct status icon color inheritance (antd #58157) — [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(select): keep selected option active style themed and avoid disabled customize input background stacking (antd #58069 / #58114) — [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(date-picker, time-picker): make the clear button keyboard accessible (antd #58132) — [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(empty): use design tokens for SVG colors to support dark mode (antd #58152) — [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(tree): default `DirectoryTree` `defaultExpandParent` to `true` (antd #58068) — [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(table): add `presentation` role to the filter dropdown wrapper (antd #58164) — [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(descriptions): avoid inflated width inside a `max-content` ancestor (antd #58203) — [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(tabs): correct the more-dropdown motion direction when the placement flips (antd #58202) — [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(form): treat `help={false}` as no help (antd #58160) — [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(menu): do not leak the `itemData` prop to the DOM element — [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(locale): add Tour translations to `km_KH` and QRCode / ColorPicker translations to `pt_BR` (antd #58140 / #58188) — [#568](https://github.com/antdv-next/antdv-next/pull/568)

**⚡ Performance**

* perf(transfer): combine enabled key iteration (antd #58168) — [#568](https://github.com/antdv-next/antdv-next/pull/568)

**📝 Documentation**

* docs: register existing debug demos, sync the Table / AutoComplete demos (antd #58134 / #58114) — [#568](https://github.com/antdv-next/antdv-next/pull/568)
* docs(rate): drop native `className` / `style` rows from the API table (antd #58196) — [#568](https://github.com/antdv-next/antdv-next/pull/568)
* docs: align `CLAUDE.md` with `AGENTS.md` to keep repo guidance consistent — [#567](https://github.com/antdv-next/antdv-next/pull/567)

**🛠 Refactor & Maintenance**

* build(deps): bump `@v-c` trigger / menu / virtual-list to their released sync versions — [#568](https://github.com/antdv-next/antdv-next/pull/568)

**🧪 Tests**

* test(radio): cover uncontrolled checked state (antd #57917) — [#568](https://github.com/antdv-next/antdv-next/pull/568)

**Full Changelog**: [antdv-next@1.3.2...antdv-next@1.3.3](https://github.com/antdv-next/antdv-next/compare/antdv-next@1.3.2...antdv-next@1.3.3)

## V1.3.2

Release Date: 2026-06-03

This patch release **fixes a batch of component issues (TimePicker / DatePicker / Pagination / Switch / Tour / Upload / Modal), syncs ant-design master accessibility and responsive fixes**, and updates the `@v-c/table` dependency.

**🐞 Fixes**

* fix(time-picker): console error when clearing values — [#562](https://github.com/antdv-next/antdv-next/pull/562)
* fix(date-picker): the `inputReadonly` property passed is invalid — [#561](https://github.com/antdv-next/antdv-next/pull/561)
* fix(pagination): text line break overflow in some scenarios — [#557](https://github.com/antdv-next/antdv-next/pull/557)
* fix(switch): emit the `click` event from the Switch component — [#556](https://github.com/antdv-next/antdv-next/pull/556)
* fix(tour): exclude `children` from the button props spread to avoid a Vue DOM warning — [#555](https://github.com/antdv-next/antdv-next/pull/555)
* fix(upload): partial slots of `UploadDragger` are not properly transmitted through — [#553](https://github.com/antdv-next/antdv-next/pull/553)
* fix: sync ant-design master accessibility and responsive fixes — [#549](https://github.com/antdv-next/antdv-next/pull/549)
* fix(modal): support global config locale — [#546](https://github.com/antdv-next/antdv-next/pull/546)

**📝 Documentation**

* docs(image): supplement `focusTrap` — [#565](https://github.com/antdv-next/antdv-next/pull/565)
* docs(carousel): remove the missing component token demo — [#564](https://github.com/antdv-next/antdv-next/pull/564)
* docs(tabs): replace `children` with `content` — [#559](https://github.com/antdv-next/antdv-next/pull/559)
* docs(readme): improve contribution steps — [#551](https://github.com/antdv-next/antdv-next/pull/551)

**🛠 Refactor & Maintenance**

* chore(deps): update `@v-c/table` to 1.1.3 — [#550](https://github.com/antdv-next/antdv-next/pull/550)
* chore(deps): update `@v-c/table` to 1.1.2 — [#548](https://github.com/antdv-next/antdv-next/pull/548)

**Full Changelog**: [antdv-next@1.3.1...antdv-next@1.3.2](https://github.com/antdv-next/antdv-next/compare/antdv-next@1.3.1...antdv-next@1.3.2)

## V1.3.1

Release Date: 2026-05-20

This patch release **syncs the ant-design 6.4.3 P1 fixes (Result / DatePicker / Select), backports the upstream 6.4.3 Table / Mentions performance improvements**, and fixes an **Image runtime warning**.

**🐞 Fixes**

* fix: sync ant-design 6.4.3 P1 fixes (Result / DatePicker / Select) — [#541](https://github.com/antdv-next/antdv-next/pull/541)
* fix: fix image warning — [#539](https://github.com/antdv-next/antdv-next/pull/539)

**⚡ Performance**

* perf(table): sync ant-design 6.4.3 Table perf and `FilterResetProps` rename — [#542](https://github.com/antdv-next/antdv-next/pull/542)
* perf(mentions): sync ant-design 6.4.3 `getMentions` reduce iteration — [#543](https://github.com/antdv-next/antdv-next/pull/543)

**🧪 Tests**

* test(Table): add a test case for the `table-demo-expand-sticky` table component — [#540](https://github.com/antdv-next/antdv-next/pull/540)

**Full Changelog**: [antdv-next@1.3.0...antdv-next@1.3.1](https://github.com/antdv-next/antdv-next/compare/antdv-next@1.3.0...antdv-next@1.3.1)

## V1.3.0

Release Date: 2026-05-16

This release focuses on **syncing ant-design to 6.4.2, introducing the new BorderBeam component, migrating Notification / Message / Typography to antd v2 semantic structure, and expanding ConfigProvider coverage**, while also fixing **TypeScript bundler deep-subpath type resolution, Message transition mismatch, Notification close button spacing when title is empty, and Image popup.close semantic key naming**.

> ⚠️ This release contains breaking changes — see the **Breaking Changes** section below.

**✨ Features**

* feat: sync ant-design@6.4.2, covering Calendar / Splitter / Image / Wave / Modal / Drawer / ConfigProvider / Table / Tabs / Form / Menu / Tag / Tree / Tour / Typography / Notification / Message
* feat(border-beam): introduce the BorderBeam glow border component with docs, demos, and unit tests
* feat(typography): migrate to antd 6.4 v2 semantic structure; add `actions.placement` for action button group position; new `root` / `actions` / `action` / `textarea` semantic keys
* feat(notification): upgrade to vc-notification@2 with full v2 semantic slots `title` / `description` / `icon` / `actions` / `progress` / `close`; add `_InternalListDoNotUseOrYouWillBeFired` internal component for doc previews
* feat(message): sync antd 6.4 v2 semantic structure (`title` / `wrapper` / `list` / `listContent`); add `_InternalListDoNotUseOrYouWillBeFired`
* feat(form): add `help` / `helpItem` / `extra` semantic class and style support
* feat(transfer): add nested `source` / `target` semantic overrides — customize `section` / `header` / `title` / `body` / `list` / `item` / `itemIcon` / `itemContent` / `footer` per side
* feat(calendar): add `itemContent` semantic class and style
* feat(modal, tour, tag, popconfirm, image, statistic, tree, tree-select, input, popconfirm): add `close` / `icon` / `clear` / `value` / `itemSwitcher` semantic class/style support
* feat(config-provider): extend global component config for Select `allowClear` / `showSearch` / `loadingIcon`, DatePicker / TimePicker `allowClear` / `clearIcon`, Modal infoIcon/successIcon/warningIcon/errorIcon, Upload `progress` / `accept`, Modal / Drawer `focusable`, Mentions `allowClear`, Cascader icons, and more
* feat(menu): refresh item extra layout and tooltip padding
* feat(mentions): wire the popup z-index through `useZIndex`
* feat(cascader): support ConfigProvider `searchIcon` / `clearIcon` / `removeIcon` / `suffixIcon`
* feat(table): support ConfigProvider column defaults with per-column merge
* feat: upgrade vc-notification@2.0.0-rc.4, vc-input@1.1.0-rc.3, vc-picker@1.1.0-rc.3, vc-table@1.1.0-rc.2, vc-select@1.1.0-rc.1, vc-slider@1.1.0-rc.1, vc-resize-observer@1.1.0-rc.1, vc-tour@1.1.0-rc.2 etc.

**💥 Breaking Changes**

* **typography**: `classes.copy` / `classes.edit` / `classes.expand` / `classes.content` (and matching `styles.*`) are removed. Migrate to the unified `classes.action` / `styles.action` (single action button) and `classes.actions` / `styles.actions` (actions container).
* **message**: `classes.content` / `styles.content` are removed — use `classes.title` / `styles.title` instead. DOM moves from `notice-description > .custom-content` to `notice-title`, and the type modifier class moves from the root to `notice-wrapper`.
* **transfer**: `classes.source` / `classes.target` change from flat strings to nested objects. The old `classes={ source: 'foo' }` becomes `classes={ source: { section: 'foo' } }`.
* **image**: `classes.popup.closeIcon` / `styles.popup.closeIcon` are renamed to `popup.close` / `popup.close`, aligning with the underlying vc-image naming.

**🐞 Fixes**

* fix(pkg): add `index.d.ts` fallback to the `./dist/*` subpath exports — resolves TypeScript `moduleResolution: bundler` / `nodenext` failing to resolve deep type imports
* fix(message): switch the transition class from `move-up` to `fade`, restoring antd 6.x enter/leave animation
* fix(message): promote the icon from inline description into the v2 icon semantic slot
* fix(notification): pad description with `padding-inline-end` when the notice is closable but has no title — prevents the close button from overlapping description text
* fix(notification): position via `--notification-top` / `--notification-bottom` CSS variables to stop the holder from spanning full height
* fix(notification, message): re-add the v1 icon-wrapper class for backward compatibility
* fix(notification): in vc-notification, drop the broken onClose array merge and the invalid TransitionGroup tag (vc-notification 2.0.0-rc.2/rc.3 follow-ups)
* fix(border-beam): adjust the `offsetPath` corner radius from `200px` to `100px` so the beam no longer breaks at corners

**📝 Documentation & Demos**

* docs: add Notification / Message / Typography / Form / Transfer / Tag / Tour / Modal / Image / Calendar / Statistic / Tree / TreeSelect / Input / Popconfirm semantic DOM preview demos with bilingual locale copy
* docs(notification, message): refactor the style-class demo to match React 6.4's green/red function-style example
* docs(border-beam): add zh-CN / en-US component docs, demos, and sidebar registration

**🔄 Internal**

* upgrade vc-notification to 2.0.0-rc.4 (full v2 semantic structure + height patcher fix + leave animation fix)
* bump vc-input / vc-picker / vc-select / vc-table / vc-slider / vc-resize-observer / vc-tour / vc-notification rc versions — see catalog for details
* upgrade vc-overflow to 1.1.0-rc.1 (RTL logical offset fix)

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.2.2...antdv-next@1.3.0

## V1.2.2

Release Date: 2026-04-28

This release focuses on **adding previous/next page navigation, supporting Table generic mode, and syncing the latest antd implementation up to 6.3.7**, while also **fixing Masonry slot typing, Card empty content rendering, Button motion, Form field behavior, and Table virtual scroll header synchronization**. It also improves the docs sidebar, Descriptions docs, column resize guidance, and synchronized documentation content.

**✨ Features**

* feat: add previous and next page turning by @selicens in [#491](https://github.com/antdv-next/antdv-next/pull/491)
* feat: support Table generic mode by @aibayanyu20 in [#496](https://github.com/antdv-next/antdv-next/pull/496)
* feat: sync antd by @aibayanyu20 in [#505](https://github.com/antdv-next/antdv-next/pull/505)
* feat: sync antd@6.3.7 by @aibayanyu20 in [#507](https://github.com/antdv-next/antdv-next/pull/507)

**🐞 Fixes**

* fix(masonry): add generic type support for the `itemRender` slot data field by @ayangweb in [#490](https://github.com/antdv-next/antdv-next/pull/490)
* fix(card): skip the empty body wrapper when there is no content by @ayangweb in [#493](https://github.com/antdv-next/antdv-next/pull/493)
* fix: fix Button motion by @aibayanyu20 in [#495](https://github.com/antdv-next/antdv-next/pull/495)
* fix: fix Form using the origin name incorrectly by @aibayanyu20 in [#498](https://github.com/antdv-next/antdv-next/pull/498)
* fix: fix Table header scroll not taking effect in virtual mode by @aibayanyu20 in [#499](https://github.com/antdv-next/antdv-next/pull/499)
* fix: fix Form auto-complete not taking effect by @aibayanyu20 in [#504](https://github.com/antdv-next/antdv-next/pull/504)

**📝 Documentation**

* docs(menu): optimize the sidebar to support opening links in a new tab by @cc-hearts in [#485](https://github.com/antdv-next/antdv-next/pull/485)
* docs(descriptions): update the Descriptions component documentation by @jiangrong-devops in [#501](https://github.com/antdv-next/antdv-next/pull/501)
* docs: fix unexpected sorting when adjusting column width by @think-gem in [#502](https://github.com/antdv-next/antdv-next/pull/502)
* docs: sync docs by @aibayanyu20 in [#506](https://github.com/antdv-next/antdv-next/pull/506)

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.2.1...antdv-next@1.2.2

## V1.2.1

Release Date: 2026-04-20

This release focuses on **fixing interaction and rendering issues across Drawer, Transfer, Affix, layer-mode icon colors, and static method locale support**, while also **improving the docs site, syncing Transfer examples and migration docs, and adding related links together with updated test snapshots**.

**🐞 Fixes**

* fix(drawer): fix `afterOpenChange` being triggered twice during initial mount by @selicens in [#466](https://github.com/antdv-next/antdv-next/pull/466)
* fix(Transfer): fix the Transfer default slot rendering empty content when used on a node without a specified `direction` by @jiangrong-devops in [#471](https://github.com/antdv-next/antdv-next/pull/471)
* fix(drawer): preserve Esc-to-close behavior when `getContainer` is `false` by @ffgenius in [#470](https://github.com/antdv-next/antdv-next/pull/470)
* fix(affix): use content height for the placeholder to fix incorrect placeholder sizing by @william-xue in [#478](https://github.com/antdv-next/antdv-next/pull/478)
* fix: fix layer-mode icon colors not taking effect and static methods not supporting locale by @aibayanyu20 in [#481](https://github.com/antdv-next/antdv-next/pull/481)

**📝 Documentation**

* docs: optimize the docs site by @selicens in [#467](https://github.com/antdv-next/antdv-next/pull/467)
* docs(Transfer): sync the antd Transfer component example docs by @jiangrong-devops in [#476](https://github.com/antdv-next/antdv-next/pull/476)
* docs: update the `migration-antdv-next` docs by @think-gem in [#474](https://github.com/antdv-next/antdv-next/pull/474)
* docs: revert the migration docs update by @selicens in [#480](https://github.com/antdv-next/antdv-next/pull/480)
* docs: add related links by @aibayanyu20 in [#486](https://github.com/antdv-next/antdv-next/pull/486)

**🛠 Refactor & Maintenance**

* test(image): update snapshots for the `alt` attribute fix by @cc-hearts in [#479](https://github.com/antdv-next/antdv-next/pull/479)

---

**👏 New Contributors**

Thanks to the following contributor for their first contribution:

* @think-gem in [#474](https://github.com/antdv-next/antdv-next/pull/474)

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.2.0...antdv-next@1.2.1

## V1.2.0

Release Date: 2026-04-15

This release focuses on **exposing missing Select instance methods, syncing the latest antd-related implementation, and fixing type, layout, and interaction issues across Breadcrumb, Space, Tree, Upload, and ConfigProvider**, while also **improving the Spin migration docs, icon/message doc copy, the LLMs docs generation workflow, and static asset maintenance**.

**✨ Features**

* feat(select): expose `blur`, `focus`, and `scrollTo` methods by @selicens in [#448](https://github.com/antdv-next/antdv-next/pull/448)
* feat: sync antd by @aibayanyu20 in [#460](https://github.com/antdv-next/antdv-next/pull/460)

**🐞 Fixes**

* fix: fix Breadcrumb slot typing by @aibayanyu20 in [#447](https://github.com/antdv-next/antdv-next/pull/447)
* fix(space): prevent `Space.Addon` content from wrapping by @selicens in [#452](https://github.com/antdv-next/antdv-next/pull/452)
* fix(Tree): fix checkbox alignment when the parent node content spans multiple lines in Tree by @jiangrong-devops in [#431](https://github.com/antdv-next/antdv-next/pull/431)
* fix: fix Upload link navigation and update dependencies by @aibayanyu20 in [#453](https://github.com/antdv-next/antdv-next/pull/453)
* fix: fix Select `getPopupContainer` from ConfigProvider not taking effect by @aibayanyu20 in [#456](https://github.com/antdv-next/antdv-next/pull/456)
* fix: fix ConfigProvider extended props not taking effect by @aibayanyu20 in [#459](https://github.com/antdv-next/antdv-next/pull/459)

**📝 Documentation**

* perf(docs): improve the LLMs docs generation workflow path by @cc-hearts in [#444](https://github.com/antdv-next/antdv-next/pull/444)
* docs(spin): add Description API and migration docs by @selicens in [#449](https://github.com/antdv-next/antdv-next/pull/449)
* fix: fix icon and message display copy in docs by @cc-hearts in [#454](https://github.com/antdv-next/antdv-next/pull/454)
* fix: correct a zh-CN typo in the Timeline docs by @jasonren0403 in [#457](https://github.com/antdv-next/antdv-next/pull/457)

**🛠 Refactor & Maintenance**

* chore(image): update image source paths by @selicens in [#445](https://github.com/antdv-next/antdv-next/pull/445)

---

**👏 New Contributors**

Thanks to the following contributor for their first contribution:

* @jasonren0403 in [#457](https://github.com/antdv-next/antdv-next/pull/457)

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.1.9...antdv-next@1.2.0


## V1.1.9

This release focuses on **fixing class duplication, missing styles, and form label behavior across Tabs, Menu, FormItem, and Image**, while also **improving style completeness in SSR rendering scenarios and optimizing type performance**.

**🐞 Fixes**

* fix(tabs): fix duplicated class names by @selicens in [#435](https://github.com/antdv-next/antdv-next/pull/435)
* fix: fix missing Menu styles in SSR rendering mode by @aibayanyu20 in [#437](https://github.com/antdv-next/antdv-next/pull/437)
* fix: fix FormItem label not taking effect by @aibayanyu20 in [#441](https://github.com/antdv-next/antdv-next/pull/441)

**🛠 Refactor & Maintenance**

* chore(image): update image source paths by @selicens in [#436](https://github.com/antdv-next/antdv-next/pull/436)
* perf: optimize type performance by @aibayanyu20 in [#442](https://github.com/antdv-next/antdv-next/pull/442)

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.1.8...antdv-next@1.1.9


## V1.1.8

This release focuses on **fixing IME input handling, style/class passthrough, and touch interactions across Input, ConfigProvider, Image, and TimePicker**, while also **improving docs layout, Tabs examples, release announcement content, and GitHub edit links**. It also introduces the initial Pro project setup and adds Claude Code collaboration guidance together with related CI workflows.

**✨ Features**

* feat: initialize the Pro project by @aibayanyu20 in [#422](https://github.com/antdv-next/antdv-next/pull/422)

**🐞 Fixes**

* fix(input): add an IME composition guard for Input and support the `changeOnComposing` prop by @shiqkuangsan in [#417](https://github.com/antdv-next/antdv-next/pull/417)
* fix: fix `style` and `class` passthrough in ConfigProvider by @aibayanyu20 in [#420](https://github.com/antdv-next/antdv-next/pull/420)
* fix(image): fix abnormal button styles in the image preview footer by @selicens in [#430](https://github.com/antdv-next/antdv-next/pull/430)
* fix: fix TimePicker columns not scrolling on touch devices by @aibayanyu20 in [#433](https://github.com/antdv-next/antdv-next/pull/433)

**📝 Documentation**

* docs(tabs): update the draggable Tabs documentation example by @jiangrong-devops in [#412](https://github.com/antdv-next/antdv-next/pull/412)
* docs(blog): optimize the release announcement content and English translation by @TAYUN in [#413](https://github.com/antdv-next/antdv-next/pull/413)
* fix(docs): correct the GitHub edit path in the documentation by @lonewolfyx in [#415](https://github.com/antdv-next/antdv-next/pull/415)
* fix(docs): fix left alignment in the documentation layout by @ouyang108 in [#425](https://github.com/antdv-next/antdv-next/pull/425)
* fix(docs): align dark theme tokens and background styles for the docs sider menu by @ffgenius in [#428](https://github.com/antdv-next/antdv-next/pull/428)

**🛠 Refactor & Maintenance**

* chore: update dependencies by @aibayanyu20 in [#416](https://github.com/antdv-next/antdv-next/pull/416)
* chore: add `CLAUDE.md` for Claude Code collaboration guidance by @shiqkuangsan in [#418](https://github.com/antdv-next/antdv-next/pull/418)
* ci: add Claude Code workflows by @shiqkuangsan in [#419](https://github.com/antdv-next/antdv-next/pull/419)

---

**👏 New Contributors**

Thanks to the following contributors for their first contributions:

* @lonewolfyx in [#415](https://github.com/antdv-next/antdv-next/pull/415)
* @TAYUN in [#413](https://github.com/antdv-next/antdv-next/pull/413)
* @ouyang108 in [#425](https://github.com/antdv-next/antdv-next/pull/425)

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.1.7...antdv-next@1.1.8


## V1.1.7

This release focuses on **fixing rendering, styling, and interaction details across cssinjs, Tree, Transfer, Image, Table, and Menu**, while also **improving mobile responsiveness in the docs site, icon search interaction, and several documentation descriptions and repository links**. It also syncs part of the behavior with antd 6.3.4.

**🐞 Fixes**

* fix(cssinjs): fix cssinjs render delay and sync related cssinjs implementation by @aibayanyu20 in [#403](https://github.com/antdv-next/antdv-next/pull/403)
* fix: fix invalid i18n for icon category titles by @selicens in [#404](https://github.com/antdv-next/antdv-next/pull/404)
* fix(popconfirm): fix invalid padding in the `style-class` demo container by @selicens in [#405](https://github.com/antdv-next/antdv-next/pull/405)
* fix(Tree): sync antd 6.3.4 and correct the custom `switcherIcon` class when `showLine` is enabled by @selicens in [#407](https://github.com/antdv-next/antdv-next/pull/407)
* fix(transfer): sync antd 6.3.4 and handle non-string `render` results when rendering items by @selicens in [#408](https://github.com/antdv-next/antdv-next/pull/408)
* fix: sync antd 6.3.4 and apply custom hover color to SubMenu parent items by @selicens in [#409](https://github.com/antdv-next/antdv-next/pull/409)
* fix(image): sync antd 6.3.4 and support `fetchPriority` prop passthrough by @selicens in [#410](https://github.com/antdv-next/antdv-next/pull/410)
* fix(table): fix controlled Popover in column titles being rendered twice when scroll is enabled by @aibayanyu20 in [#411](https://github.com/antdv-next/antdv-next/pull/411)

**📝 Documentation**

* docs: update key descriptions from React to Vue and add column key notes by @jiangrong-devops in [#399](https://github.com/antdv-next/antdv-next/pull/399)
* feat(docs): add mobile responsive adaptation for the docs site by @william-xue in [#400](https://github.com/antdv-next/antdv-next/pull/400)
* docs(icon): scroll to the icon list after searching by @z-kunf in [#401](https://github.com/antdv-next/antdv-next/pull/401)
* docs: update the documentation repository URL by @ayangweb in [#406](https://github.com/antdv-next/antdv-next/pull/406)

---

**👏 New Contributors**

Thanks to the following contributors for their first contributions:

* @william-xue in [#400](https://github.com/antdv-next/antdv-next/pull/400)
* @ayangweb in [#406](https://github.com/antdv-next/antdv-next/pull/406)

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.1.6...antdv-next@1.1.7


## V1.1.6

This release focuses on **fixing styling and interaction details across Menu, Divider, and Image**, while also **improving the Modal docs, dark-mode contrast logic, and the theme preview experience**. It also adds dark-themed payment QR codes to the sponsor page to expand community support options.

**✨ Features**

* feat(sponsor): add darkingtail payment QR codes with dark-theme presentation by @darkingtail in [#395](https://github.com/antdv-next/antdv-next/pull/395)
* feat(preview-theme): use `antdv-style` for theme preview and support copying theme code by @ffgenius in [#397](https://github.com/antdv-next/antdv-next/pull/397)

**🐞 Fixes**

* fix(menu): align collapsed icons when using custom `collapsedIconSize` by @wxfengg in [#385](https://github.com/antdv-next/antdv-next/pull/385)
* fix: fix focus trap by @aibayanyu20 in [#389](https://github.com/antdv-next/antdv-next/pull/389)
* fix(divider): fix `class` attrs not being applied correctly when passed through attrs by @cc-hearts in [#394](https://github.com/antdv-next/antdv-next/pull/394)
* fix: fix initial Menu highlight state by @aibayanyu20 in [#396](https://github.com/antdv-next/antdv-next/pull/396)
* fix(image): fix mask blur behavior when `mask` is `true` by @448847482 in [#398](https://github.com/antdv-next/antdv-next/pull/398)

**📝 Documentation**

* docs: fix missing Modal documentation parameters by @jauqasx in [#388](https://github.com/antdv-next/antdv-next/pull/388)
* fix(docs): refine theme picker contrast logic for dark mode by @wxfengg in [#392](https://github.com/antdv-next/antdv-next/pull/392)

---

**👏 New Contributors**

Thanks to the following contributors for their first contributions:

* @wxfengg in [#385](https://github.com/antdv-next/antdv-next/pull/385)
* @448847482 in [#398](https://github.com/antdv-next/antdv-next/pull/398)

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.1.5...antdv-next@1.1.6


## V1.1.5

This release focuses on **fixing rendering, styling, and interaction issues across Select, Layout, Grid, Form, and Image**, while also **improving local Playground debugging and expanding documentation content**. It also adds a WeChat official account QR code entry and includes documentation description updates together with a dynamic placeholder fix.

**✨ Features**

* feat(playground): add `VC_LOCAL` mode for local `@v-c/*` package debugging by @shiqkuangsan in [#371](https://github.com/antdv-next/antdv-next/pull/371)
* feat: add WeChat official account QR code by @selicens in [#380](https://github.com/antdv-next/antdv-next/pull/380)

**🐞 Fixes**

* fix: fix Select render error by @aibayanyu20 in [#370](https://github.com/antdv-next/antdv-next/pull/370)
* fix(style): improve Link `focus-visible` outline for accessibility by @darkingtail in [#376](https://github.com/antdv-next/antdv-next/pull/376)
* fix(grid): add `xxxl` breakpoint to media size mapping by @darkingtail in [#378](https://github.com/antdv-next/antdv-next/pull/378)
* fix(form): remove hardcoded SimSun font from required mark by @darkingtail in [#377](https://github.com/antdv-next/antdv-next/pull/377)
* fix(image): improve preview mask blur transition and movable cursor styles by @darkingtail in [#375](https://github.com/antdv-next/antdv-next/pull/375)
* fix: fix duplicate Layout class application by @aibayanyu20 in [#379](https://github.com/antdv-next/antdv-next/pull/379)
* fix: fix dynamic placeholder by @Rascal-Coder in [#383](https://github.com/antdv-next/antdv-next/pull/383)

**📝 Documentation**

* docs(table): document Table props performance notes by @cc-hearts in [#373](https://github.com/antdv-next/antdv-next/pull/373)
* docs: sync and fix index page descriptions (zh-CN & en-US) by @jauqasx in [#374](https://github.com/antdv-next/antdv-next/pull/374)

---

**👏 New Contributors**

Thanks to the following contributor for their first contribution:

* @jauqasx in [#374](https://github.com/antdv-next/antdv-next/pull/374)

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.1.4...antdv-next@1.1.5


## V1.1.4

This release focuses on **adding SFC usage examples for Menu and Collapse together with a theme editor integration**, **fixing interaction and style issues in Input.Search and TreeSelect**, and **improving SSR performance while upgrading parts of the tooling stack**. It also includes several documentation rendering and compatibility fixes.

**✨ Features**

* feat(editor): use antd theme editor by @ffgenius in [#365](https://github.com/antdv-next/antdv-next/pull/365)
* feat: add SFC usage for Menu and Collapse by @aibayanyu20 in [#366](https://github.com/antdv-next/antdv-next/pull/366)

**🐞 Fixes**

* fix: fix TreeSelect hover style by @aibayanyu20 in [#362](https://github.com/antdv-next/antdv-next/pull/362)
* fix: fix Input.Search triggering the clear event twice by @aibayanyu20 in [#361](https://github.com/antdv-next/antdv-next/pull/361)

**📝 Documentation**

* docs(input): supplement `clearIcon` slot docs by @selicens in [#355](https://github.com/antdv-next/antdv-next/pull/355)
* docs: fix compatibility notes for lower Chrome versions by @aibayanyu20 in [#357](https://github.com/antdv-next/antdv-next/pull/357)
* docs(table): fix Table docs render error by @cc-hearts in [#363](https://github.com/antdv-next/antdv-next/pull/363)
* docs(drawer/tabs/time-picker/upload): fix render errors in related docs by @cc-hearts in [#364](https://github.com/antdv-next/antdv-next/pull/364)
* docs: fix and update documentation content by @aibayanyu20 in [#367](https://github.com/antdv-next/antdv-next/pull/367)

**🛠 Refactor & Maintenance**

* perf: improve SSR performance by @aibayanyu20 in [#356](https://github.com/antdv-next/antdv-next/pull/356)
* chore: bump Vite version and update dependencies by @cc-hearts in [#359](https://github.com/antdv-next/antdv-next/pull/359)
* chore: bump Vitest version by @cc-hearts in [#360](https://github.com/antdv-next/antdv-next/pull/360)

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.1.3...antdv-next@1.1.4


## V1.1.3

This release focuses on **fixing behavior issues in Select, Form, InputNumber, and Splitter**, while also **syncing Timeline details with antd 6.3.2**. It also improves the docs site with a direct entry to open demos in Playground for easier debugging and inspection.

**✨ Features**

* feat: sync Timeline `showLine` alignment with custom `titleHeight` from antd 6.3.2 by @selicens in [#346](https://github.com/antdv-next/antdv-next/pull/346)

**🐞 Fixes**

* fix: fix Select abnormal value handling by @aibayanyu20 in [#340](https://github.com/antdv-next/antdv-next/pull/340)
* fix: fix Select class parsing in DOM attributes by @aibayanyu20 in [#343](https://github.com/antdv-next/antdv-next/pull/343)
* fix(splitter): fix incorrect size calculation when partially controlled by @darkingtail in [#347](https://github.com/antdv-next/antdv-next/pull/347)
* fix: fix InputNumber cursor restore not taking effect in `format` scenarios by @aibayanyu20 in [#352](https://github.com/antdv-next/antdv-next/pull/352)
* fix: fix Form `rules.validateTrigger` errors and support the new `tel` rule by @aibayanyu20 in [#350](https://github.com/antdv-next/antdv-next/pull/350)

**📝 Documentation**

* docs: add an entry to open demos in Playground from the docs site by @aibayanyu20 in [#339](https://github.com/antdv-next/antdv-next/pull/339)

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.1.1...antdv-next@1.1.3


## V1.1.1

This release focuses on **improving API parity with Ant Design**, **expanding slot/SFC support for more components**, and **fixing behavior issues across Modal, Menu, Tree, Slider, Switch, Skeleton, and more**. It also adds broader unit test coverage and updates the documentation site.

**✨ Features**

* feat: support SFC item components for Timeline / Descriptions / Breadcrumb, and enhance Menu slot rendering with docs/tests by @aibayanyu20 in [#295](https://github.com/antdv-next/antdv-next/pull/295)
* feat: Form.Item now supports `tooltip` / `help` / `label` / `extra` slots by @aibayanyu20 in [#301](https://github.com/antdv-next/antdv-next/pull/301)
* feat: add `MaskType` by @mengxianghan in [#318](https://github.com/antdv-next/antdv-next/pull/318)
* feat: sync Progress and theme preview behavior with antd by @han1548772930 in [#329](https://github.com/antdv-next/antdv-next/pull/329)
* feat: sync `sizeType` by @aibayanyu20 in [#338](https://github.com/antdv-next/antdv-next/pull/338)

**🐞 Fixes**

* fix(tour): preserve step-level semantic classes in `panelRender` by @shiqkuangsan in [#291](https://github.com/antdv-next/antdv-next/pull/291)
* fix(slider): correct `tabindex` prop name to `tabIndex` by @shiqkuangsan in [#296](https://github.com/antdv-next/antdv-next/pull/296)
* fix: validate Message uses label correctly by @Rascal-Coder in [#305](https://github.com/antdv-next/antdv-next/pull/305)
* fix: fix Menu keyPath order being reversed by @aibayanyu20 in [#311](https://github.com/antdv-next/antdv-next/pull/311)
* fix(modal): fix default blur mode not taking effect and update related description by @mengxianghan in [#314](https://github.com/antdv-next/antdv-next/pull/314)
* fix: fix Tooltip icon rendering by @aibayanyu20 in [#313](https://github.com/antdv-next/antdv-next/pull/313)
* fix(modal): add `KeyboardEvent` support to `onCancel` type by @utianhuan666 in [#324](https://github.com/antdv-next/antdv-next/pull/324)
* fix: fix Form.Item ref inheritance by @aibayanyu20 in [#325](https://github.com/antdv-next/antdv-next/pull/325)
* fix: fix Switch controlled mode by @aibayanyu20 in [#328](https://github.com/antdv-next/antdv-next/pull/328)
* fix: fix Tree `checkedKeys` object handling by @aibayanyu20 in [#333](https://github.com/antdv-next/antdv-next/pull/333)
* fix: fix Segmented motion by @aibayanyu20 in [#334](https://github.com/antdv-next/antdv-next/pull/334)
* fix: fix Skeleton size not taking effect by @aibayanyu20 in [#337](https://github.com/antdv-next/antdv-next/pull/337)

**🧪 Tests**

This release adds unit tests for Tabs, Tour, ColorPicker, cssinjs, Slider, Table, Image, FloatButton, and TimePicker.

* test(tabs): add unit tests by @shiqkuangsan in [#290](https://github.com/antdv-next/antdv-next/pull/290)
* test: add ColorPicker unit tests and cssinjs unit tests by @aibayanyu20 in [#292](https://github.com/antdv-next/antdv-next/pull/292)
* test(tour): add unit tests by @shiqkuangsan in [#294](https://github.com/antdv-next/antdv-next/pull/294)
* test(slider): add unit tests by @shiqkuangsan in [#298](https://github.com/antdv-next/antdv-next/pull/298)
* test(table): add unit tests by @shiqkuangsan in [#302](https://github.com/antdv-next/antdv-next/pull/302)
* test(image): add unit tests by @darkingtail in [#307](https://github.com/antdv-next/antdv-next/pull/307)
* test(float-button): add unit tests by @darkingtail in [#306](https://github.com/antdv-next/antdv-next/pull/306)
* test(time-picker): add unit tests by @shiqkuangsan in [#308](https://github.com/antdv-next/antdv-next/pull/308)

**📝 Documentation**

* docs: add SEO performance improvements by @aibayanyu20 in [#293](https://github.com/antdv-next/antdv-next/pull/293)
* docs(covers): correct the QRCode property name to `QrCode` (camel case) by @utianhuan666 in [#299](https://github.com/antdv-next/antdv-next/pull/299)
* docs: update docs and LLM script by @aibayanyu20 in [#322](https://github.com/antdv-next/antdv-next/pull/322)
* docs(table): add column documentation by @cc-hearts in [#336](https://github.com/antdv-next/antdv-next/pull/336)

**🛠 Refactor & Maintenance**

* chore(cascader): bump version by @cc-hearts in [#304](https://github.com/antdv-next/antdv-next/pull/304)
* fix: remove duplicate `initMotionCommonLeave` function by @utianhuan666 in [#323](https://github.com/antdv-next/antdv-next/pull/323)
* fix(deps): bump `@v-c/select` to `^1.0.17` by @shiqkuangsan in [#326](https://github.com/antdv-next/antdv-next/pull/326)

---

**👏 New Contributors**

Thanks to the following contributor for their first contribution:

* @mengxianghan in [#314](https://github.com/antdv-next/antdv-next/pull/314)

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.1.0...antdv-next@1.1.1


## V1.1.0

This release focuses on **syncing with antd v6.3.1**, **fixing component behavior and accessibility issues**, and **expanding unit test coverage** across more components. It also includes documentation updates, CI/script maintenance, and sponsor/readme improvements.

**✨ Features**

* feat(sponsor): optimize the style of the custom amount input box by @ffgenius in [#250](https://github.com/antdv-next/antdv-next/pull/250)
* feat: sync antd 6.3.1 by @ffgenius in [#269](https://github.com/antdv-next/antdv-next/pull/269)
* feat(readme): change contributor image to Open Collective link by @ffgenius in [#274](https://github.com/antdv-next/antdv-next/pull/274)
* feat: perf prop types by @aibayanyu20 in [#278](https://github.com/antdv-next/antdv-next/pull/278)

**🐞 Fixes**

* fix(cascader): add missing deprecated warning for `popupClassName` by @darkingtail in [#242](https://github.com/antdv-next/antdv-next/pull/242)
* fix(collapse): use `prefixCls.value` in CollapsePanel no-arrow class by @shiqkuangsan in [#244](https://github.com/antdv-next/antdv-next/pull/244)
* fix: fix form directive not effect & add test unit by @aibayanyu20 in [#243](https://github.com/antdv-next/antdv-next/pull/243)
* fix(tree): relax `treeData` type to accept custom data nodes by @darkingtail in [#260](https://github.com/antdv-next/antdv-next/pull/260)
* fix(pagination): fix change event trigger by @cc-hearts in [#265](https://github.com/antdv-next/antdv-next/pull/265)
* fix(image): cover slot not rendered when preview mask is configured by @shiqkuangsan in [#272](https://github.com/antdv-next/antdv-next/pull/272)
* fix(skeleton): synchronise the DOM element styles of Skeleton by @utianhuan666 in [#258](https://github.com/antdv-next/antdv-next/pull/258)
* fix(checkbox): support controlled state for checkbox by @cc-hearts in [#275](https://github.com/antdv-next/antdv-next/pull/275)
* fix(notification): correct expose key mismatch for `classNames` by @shiqkuangsan in [#279](https://github.com/antdv-next/antdv-next/pull/279)
* fix(a11y): apply `prefers-reduced-motion` to Radio and Segmented by @darkingtail in [#281](https://github.com/antdv-next/antdv-next/pull/281)
* fix(auto-complete): fix default display of custom input placeholder by @cc-hearts in [#283](https://github.com/antdv-next/antdv-next/pull/283)
* fix(tabs): fix dead onPrevClick/onNextClick deprecation warning by @shiqkuangsan in [#287](https://github.com/antdv-next/antdv-next/pull/287)
* fix(tabs): fix `renderTabBar` prop variable shadowing by @shiqkuangsan in [#286](https://github.com/antdv-next/antdv-next/pull/286)
* fix: fix slick height by @aibayanyu20 in [#288](https://github.com/antdv-next/antdv-next/pull/288)
* fix: fix table loading & no data empty state by @aibayanyu20 in [#289](https://github.com/antdv-next/antdv-next/pull/289)

**🧪 Tests**

This release adds unit tests for DatePicker, Progress, Collapse, Popconfirm, Drawer, Message, Dropdown, Mentions, and Notification.

* test(date-picker): add unit test by @aibayanyu20 in [#233](https://github.com/antdv-next/antdv-next/pull/233)
* test(progress): add unit tests for Progress component by @darkingtail in [#246](https://github.com/antdv-next/antdv-next/pull/246)
* test(collapse): add unit tests for Collapse component by @shiqkuangsan in [#247](https://github.com/antdv-next/antdv-next/pull/247)
* test(popconfirm): add unit tests for Popconfirm component by @darkingtail in [#248](https://github.com/antdv-next/antdv-next/pull/248)
* test(drawer): add unit tests for Drawer component by @darkingtail in [#252](https://github.com/antdv-next/antdv-next/pull/252)
* test(message): add unit tests for Message component by @darkingtail in [#263](https://github.com/antdv-next/antdv-next/pull/263)
* test(dropdown): add unit tests for Dropdown component by @shiqkuangsan in [#266](https://github.com/antdv-next/antdv-next/pull/266)
* test(mentions): add unit tests for Mentions component by @shiqkuangsan in [#270](https://github.com/antdv-next/antdv-next/pull/270)
* test(notification): add unit tests for Notification component by @shiqkuangsan in [#284](https://github.com/antdv-next/antdv-next/pull/284)

**📝 Documentation**

* fix(docs): adjust scrollbar width styling for modal lock by @han1548772930 in [#245](https://github.com/antdv-next/antdv-next/pull/245)
* docs: add examples for browser import by @selicens in [#255](https://github.com/antdv-next/antdv-next/pull/255)
* docs(typography): fix formatting of `enterIcon` prop description by @wujighostking in [#262](https://github.com/antdv-next/antdv-next/pull/262)
* docs(cascader): supplement semantic DOM and add unit tests by @ffgenius in [#261](https://github.com/antdv-next/antdv-next/pull/261)
* chore(docs): add sponsor qrcode for shiqkuangsan by @shiqkuangsan in [#271](https://github.com/antdv-next/antdv-next/pull/271)

**🛠 Refactor & Maintenance**

* ci: change docs scripts generate by @aibayanyu20 in [#249](https://github.com/antdv-next/antdv-next/pull/249)
* chore(select/image/util): bump version by @cc-hearts in [#277](https://github.com/antdv-next/antdv-next/pull/277)

---

**👏 New Contributors**

Thanks to the following contributors for their first contributions:

* @han1548772930 in [#245](https://github.com/antdv-next/antdv-next/pull/245)
* @utianhuan666 in [#258](https://github.com/antdv-next/antdv-next/pull/258)

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.0.5...antdv-next@1.1.0


## V1.0.5

This release focuses on **fixing component interaction and data flow issues**, while also **expanding unit test coverage** for more components. It includes fixes for Tooltip, DatePicker, Autocomplete, Select, Descriptions, and app-level class/style handling.

**🐞 Fixes**

* fix: passive clear of `v-model` value not working by @aibayanyu20 in [#228](https://github.com/antdv-next/antdv-next/pull/228)
* fix(tooltip): fix incorrect position calculation when arrow is displayed by @cc-hearts in [#231](https://github.com/antdv-next/antdv-next/pull/231)
* fix: improve two-way binding and one-way data flow handling by @aibayanyu20 in [#230](https://github.com/antdv-next/antdv-next/pull/230)
* fix: fix app class & style ref deconstruction by @aibayanyu20 in [#232](https://github.com/antdv-next/antdv-next/pull/232)
* fix: Autocomplete input clears automatically when pressing Enter by @aibayanyu20 in [#234](https://github.com/antdv-next/antdv-next/pull/234)
* fix(descriptions): render `id` prop on root element by @shiqkuangsan in [#236](https://github.com/antdv-next/antdv-next/pull/236)
* fix: DatePicker manual clear not working by @aibayanyu20 in [#237](https://github.com/antdv-next/antdv-next/pull/237)
* fix: fix Select `showSearchConfig` by @aibayanyu20 in [#240](https://github.com/antdv-next/antdv-next/pull/240)

**🧪 Tests**

This release adds unit tests for Splitter, Steps, and Popover to improve regression protection.

* test(splitter): add unit test by @cc-hearts in [#227](https://github.com/antdv-next/antdv-next/pull/227)
* test(steps): add unit tests by @z-kunf in [#222](https://github.com/antdv-next/antdv-next/pull/222)
* test(popover): add unit tests for Popover component by @shiqkuangsan in [#239](https://github.com/antdv-next/antdv-next/pull/239)

---

**👏 New Contributors**

Thanks to the following contributors for their first contributions:

* @z-kunf in [#222](https://github.com/antdv-next/antdv-next/pull/222)

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.0.4...antdv-next@1.0.5


## V1.0.4

This release focuses on **expanding unit test coverage**, **fixing component behavior issues**, and **improving docs/playground tooling**. It also includes style sync updates, project structure refinements, and **improved Nuxt compatibility**.

**✨ Features**

* feat: add ts & js code source by @cc-hearts in [#187](https://github.com/antdv-next/antdv-next/pull/187)
* feat(playground): add playground for debugging by @cc-hearts in [#192](https://github.com/antdv-next/antdv-next/pull/192)
* feat: sync antd style by @aibayanyu20 in [#223](https://github.com/antdv-next/antdv-next/pull/223)
* Nuxt compatibility improvements (cssinjs priority / order attr fix) by @aibayanyu20 in [#217](https://github.com/antdv-next/antdv-next/pull/217)

**🐞 Fixes**

* fix(colorPicker): `arrow` is invalid by @ffgenius in [#182](https://github.com/antdv-next/antdv-next/pull/182)
* fix: resolve `verify-commit.js` failure in git worktrees by @shiqkuangsan in [#193](https://github.com/antdv-next/antdv-next/pull/193)
* fix(config-provider): add missing masonry config to `PASSED_PROPS` by @shiqkuangsan in [#198](https://github.com/antdv-next/antdv-next/pull/198)
* fix(tabs): unresponsive `content` and slot `content` behavior by @ming4762 in [#197](https://github.com/antdv-next/antdv-next/pull/197)
* fix: update `demoTest` path after playground restructure by @shiqkuangsan in [#201](https://github.com/antdv-next/antdv-next/pull/201)
* fix(calendar): use correct `Dayjs` type and `v-model:value` in select demo by @shiqkuangsan in [#202](https://github.com/antdv-next/antdv-next/pull/202)
* fix: fix select hover range by @aibayanyu20 in [#207](https://github.com/antdv-next/antdv-next/pull/207)
* fix(card): emit `update:activeTabKey` and add unit tests by @darkingtail in [#213](https://github.com/antdv-next/antdv-next/pull/213)
* fix(tree-select): avoid duplicate event transmission by @ming4762 in [#210](https://github.com/antdv-next/antdv-next/pull/210)

**🧪 Tests**

This release adds and expands unit tests for multiple components, improving overall test coverage and regression protection.

* test(skeleton): add unit tests by @shiqkuangsan in [#183](https://github.com/antdv-next/antdv-next/pull/183)
* test(typography): add wrapper and semantic tests by @shiqkuangsan in [#194](https://github.com/antdv-next/antdv-next/pull/194)
* test(statistic): add unit tests by @shiqkuangsan in [#191](https://github.com/antdv-next/antdv-next/pull/191)
* test(spin): add unit tests by @shiqkuangsan in [#189](https://github.com/antdv-next/antdv-next/pull/189)
* test(tag): add unit tests by @shiqkuangsan in [#190](https://github.com/antdv-next/antdv-next/pull/190)
* test(masonry): add unit tests by @shiqkuangsan in [#204](https://github.com/antdv-next/antdv-next/pull/204)
* test(timeline): add unit tests by @shiqkuangsan in [#205](https://github.com/antdv-next/antdv-next/pull/205)
* test(tooltip): add tooltip unit test by @cc-hearts in [#211](https://github.com/antdv-next/antdv-next/pull/211)
* test(checkbox): add unit tests for Checkbox and CheckboxGroup by @darkingtail in [#216](https://github.com/antdv-next/antdv-next/pull/216)
* test(cascader): add unit tests for Cascader and CascaderPanel by @darkingtail in [#215](https://github.com/antdv-next/antdv-next/pull/215)
* test(carousel): add unit tests for Carousel by @darkingtail in [#214](https://github.com/antdv-next/antdv-next/pull/214)
* test(grid): add unit tests for Row and Col components by @shiqkuangsan in [#218](https://github.com/antdv-next/antdv-next/pull/218)
* test(radio): add unit tests for Radio, RadioGroup, RadioButton by @shiqkuangsan in [#219](https://github.com/antdv-next/antdv-next/pull/219)
* test(descriptions): add unit tests for Descriptions component by @shiqkuangsan in [#220](https://github.com/antdv-next/antdv-next/pull/220)

**📝 Documentation**

* docs: support layer mode by @aibayanyu20 in [#186](https://github.com/antdv-next/antdv-next/pull/186)
* docs: support sponsor by @aibayanyu20 in [#208](https://github.com/antdv-next/antdv-next/pull/208)

**🛠 Refactor & Maintenance**

* refactor: optimize project structure by @ffgenius in [#195](https://github.com/antdv-next/antdv-next/pull/195)

---

**👏 New Contributors**

Thanks to the following contributors for their first contributions:

* @ming4762 in [#197](https://github.com/antdv-next/antdv-next/pull/197)

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.0.3...antdv-next@1.0.4


## V1.0.3

This release mainly focuses on **improving test coverage, fixing documentation issues, and enhancing overall stability**. It also syncs with antd v6.3.0 and includes performance optimizations for css-in-js.

**✨ Features**

* Sync with **antd v6.3.0** and optimize css-in-js performance (#163)
* SSR support, and add `valueFormat` support for ColorPicker / TimePicker / DatePicker (#177)
* Sync Skeleton component (#171)
* Documentation site now supports custom themes (#166, #178)
* Add unit tests for Avatar and AvatarGroup (#126)

**🐞 Fixes**

* Fix trigger not closing on click (#134)
* Fix hidden cancel button in info/success/warning modals (#167)
* Fix TreeSelect multi-checkbox style issues (#169)
* Fix progress animation overflow (#173)
* Fix inverted responsive collapse logic in Layout Sider (#158, #155)
* Fix eslint config type errors (#142)
* Fix incorrect variable reference (#180)

**🧪 Tests**

This release significantly expands component test coverage and semantic DOM tests, including:

Avatar, Badge, Breadcrumb, Button, Calendar, Divider, Empty, Flex, Input, InputNumber, Layout, QRCode, Rate, Result, Segmented, Space, Switch, Transfer, Tree, TreeSelect, and more.

Related PRs: #128, #130, #136, #137, #140, #143, #145, #147, #148, #151, #154, #156, #159, #160, #161, #162, #172, #175, #176

**📝 Documentation**

* Fix API documentation formatting issues for DatePicker, Select, Upload, Drawer, Image, Anchor, Pagination, and more
* Update breakpoint and collapse callback types in Layout documentation
* Fix Grid documentation syntax
* Fix FloatButton API examples
* Update Button documentation links

Related PRs: #131, #132, #133, #135, #138, #139, #144, #146, #150, #153, #164, #181

---

**👏 New Contributors**

Thanks to the following contributors for their first contributions:

* @Darkingtail
* @shiqkuangsan
* @wujighostking
* @rookie-orange

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.0.2...antdv-next@1.0.3


## V1.0.2 

**Features**

* feat: Sync with Ant Design v6.2.3 by @aibayanyu20 in [#102](https://github.com/antdv-next/antdv-next/pull/102)
* feat: Add `prepare` script by @qianYuanJ in [#109](https://github.com/antdv-next/antdv-next/pull/109)
* docs: Add global search by @aibayanyu20 in [#122](https://github.com/antdv-next/antdv-next/pull/122)

**Bug Fixes**

* fix(input-number): Resolve min/max responsiveness issue and remove console output by @selicens in [#104](https://github.com/antdv-next/antdv-next/pull/104)
* fix: Correct CSS variable calculation error by @ffgenius in [#107](https://github.com/antdv-next/antdv-next/pull/107)
* fix: Restore Vue Language Tools event hints by @aibayanyu20 in [#108](https://github.com/antdv-next/antdv-next/pull/108)
* fix: Fix RangePicker issues by @aibayanyu20 in [#112](https://github.com/antdv-next/antdv-next/pull/112)
* fix(popconfirm): Fix invalid async close behavior when using Promise by @selicens in [#114](https://github.com/antdv-next/antdv-next/pull/114)
* fix: Set default menu title to avoid `null` by @aibayanyu20 in [#125](https://github.com/antdv-next/antdv-next/pull/125)

**Refactor & Maintenance**

* refactor(i18n): Centralize i18n files by @ffgenius in [#116](https://github.com/antdv-next/antdv-next/pull/116)
* chore(i18n): Extract inline locales into centralized files by @ffgenius in [#124](https://github.com/antdv-next/antdv-next/pull/124)
* chore: Update documentation by @yushi0114 in [#111](https://github.com/antdv-next/antdv-next/pull/111)

**Tests**

* test(typography): Add tests by @cc-hearts in [#115](https://github.com/antdv-next/antdv-next/pull/115)
* test(auto-complete): Add unit tests and improve semantic DOM coverage by @ffgenius in [#119](https://github.com/antdv-next/antdv-next/pull/119)
* test(select): Add unit tests and improve semantic DOM coverage by @ffgenius in [#121](https://github.com/antdv-next/antdv-next/pull/121)

**Documentation**

* docs: Fix typo in the Vite usage section by @dzzzzzy in [#118](https://github.com/antdv-next/antdv-next/pull/118)
* fix(docs): Correct typo in the i18n chapter by @dzzzzzy in [#120](https://github.com/antdv-next/antdv-next/pull/120)

**New Contributors**

* @qianYuanJ made their first contribution in [#109](https://github.com/antdv-next/antdv-next/pull/109)
* @yushi0114 made their first contribution in [#111](https://github.com/antdv-next/antdv-next/pull/111)
* @dzzzzzy made their first contribution in [#118](https://github.com/antdv-next/antdv-next/pull/118)

**Full Changelog**
[https://github.com/antdv-next/antdv-next/compare/antdv-next@1.0.1...antdv-next@1.0.2](https://github.com/antdv-next/antdv-next/compare/antdv-next@1.0.1...antdv-next@1.0.2)



## V1.0.0 - 2026-02-03

- Synchronized update to Ant Design v6.2.2
- Fixed several known issues and improved component stability
- Replaced `classNames` → `classes`
- Optimized `Select.Option` to use `options` instead, with the same optimization applied to all Select-type components
- Optimized `Checkbox.Group` to use `options` instead
- Optimized `Radio.Group` to use `options` instead
- For more details, please refer to the [Migration Guide](/docs/vue/migration-antdv-next)
