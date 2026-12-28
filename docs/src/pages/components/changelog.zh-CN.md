---
title: 组件更新日志
---

## V1.9.0

发布日期：2026-12-28

本次版本调整了 Form 的赋值行为，并让一批数据录入组件与绑定值保持一致。`setFieldsValue`、`setFieldValue` 和 `setFields` 不再触发校验，回填数据时不会立即出现报错；Slider、Cascader、TreeSelect 和 ColorPicker 始终显示绑定的值。新增 `useInjectFormItemContext`，自定义表单控件不是 FormItem 的直接子节点时也能触发校验；Table 的 `showExpandAll` 支持树形数据。组件挂载和更新的开销进一步降低，同时包含一批从 Ant Design 同步的修复。升级前还请留意：ConfigProvider 配置了 `tag.closable` 或 `tag.closeIcon` 时，没有单独设置的 Tag 现在会显示关闭按钮；Table、Radio 等组件以前不会触发的 `scroll`、`focus`、`blur` 监听现在会执行。由于包含行为变化，本次以 minor 版本发布。

> ⚠️ 本版本包含破坏性改动，详情见 **破坏性变更** 章节。

**✨ 新功能 Features**

* feat(form)：新增 `useInjectFormItemContext`（也可通过 `Form.useInjectFormItemContext` 调用），自定义表单控件不是 FormItem 的直接子节点时，也能获取字段 `id`、触发 `change` / `blur` / `focus` 校验和清空校验结果（[#1440](https://github.com/antdv-next/antdv-next/pull/1440)）
* feat(table)：`expandable.showExpandAll` 支持树形数据，点击表头的按钮可以展开或收起当前页的所有层级（#60283，[#1429](https://github.com/antdv-next/antdv-next/pull/1429)，[#1458](https://github.com/antdv-next/antdv-next/pull/1458)）。注意：以前在树形数据上设置了 `showExpandAll` 但没有生效的表格，现在表头会出现这个按钮

**💥 破坏性变更 Breaking Changes**

* **form**：`setFieldsValue`、`setFieldValue` 和 `setFields` 只赋值，不再触发校验，并清空值有变化的字段的旧校验结果，与 Ant Design 一致；`setFields` 会保留传入的 `errors` 和 `warnings`。依赖赋值后自动校验的代码，需要在赋值后调用 `validateFields`。用户输入、直接修改 `model`，以及在控件自身的 `change`、`input`、`blur` 等事件里调用这些方法，仍会校验（[#1441](https://github.com/antdv-next/antdv-next/pull/1441)）
* **form**：`setFieldsValue` 和 `setFields` 触发 `fieldsChange` 时，第一个参数只包含写入的字段，需要全部字段时请使用第二个参数；`setFieldValue` 每次调用只触发一次 `valuesChange`（[#1441](https://github.com/antdv-next/antdv-next/pull/1441)）
* **slider, cascader, tree-select, color-picker**：绑定的 `value` 没有更新时，界面显示绑定的值，不再显示用户刚选的值。只传 `value` 而不更新它时，界面会保持原值；Slider 只在 `changeComplete` 中更新 `value` 的写法不再有效，因为拖动结束时拿到的是绑定的旧值，请使用 `v-model:value` 或在 `change` 中更新（[#1446](https://github.com/antdv-next/antdv-next/pull/1446)，[#1461](https://github.com/antdv-next/antdv-next/pull/1461)）
* **rate, slider, checkbox, tree-select, cascader, color-picker, switch**：先更新 `v-model` 再触发 `change`，在 `change` 中设置的值不再被覆盖。在这些控件（Checkbox 仅指 Checkbox.Group）的 `change` 中读取 `v-model`，得到的是新值（[#1441](https://github.com/antdv-next/antdv-next/pull/1441)）

**🐞 问题修复 Fixes**

* fix(form)：`setFieldsValue` 使用 `users.0.first` 这类带点号的 key 时不再覆盖整个列表，`'list.0'` 可以匹配 `['list', 0]`；`setFields` 保留传入的 `touched: false`；`validateFields`、`clearValidate`、`resetFields` 和 `setFields` 对所有同名的 FormItem 生效；在控件的 `blur` 中修改值时，失焦校验使用修改后的值；在深度监听中用 `setFieldValue` 设置每行的计算值，不再循环触发（[#1441](https://github.com/antdv-next/antdv-next/pull/1441)）
* fix(form)：`resetFields` 后立即改回原值时，下一次修改不再被忽略，也不会把刚删除的行加回来；动态列表使用稳定的行 key 时，重置、赋值与增删或移动行同时发生不再误校验或漏校验，父级 FormItem 汇总的其他行报错也不再丢失（[#1441](https://github.com/antdv-next/antdv-next/pull/1441)）
* fix(form)：`scrollToFirstError` 滚动到页面上第一个可见的错误字段，动态增删字段后不再滚动到靠后的字段，第一个错误字段没有渲染时也能滚动（#60269，[#1451](https://github.com/antdv-next/antdv-next/pull/1451)）；多个没有设置 `name` 的 Form 存在同名字段时，`scrollToFirstError`、`scrollToField` 和 `focusField` 不再定位到其他 Form 的字段（[#1459](https://github.com/antdv-next/antdv-next/pull/1459)）
* fix(radio, segmented, input, checkbox)：Radio、Radio.Group、Segmented 和 Input.OTP 失焦时可以触发校验，Radio、Radio.Group 和 Segmented 会触发 `focus` 和 `blur` 事件，Input.OTP 新增 `blur` 事件，其中 Radio.Group、Segmented 和 Input.OTP 只在焦点离开整个控件时触发 `blur`；Checkbox 失焦时不再重复校验（[#1441](https://github.com/antdv-next/antdv-next/pull/1441)）
* fix(radio)：RadioButton 触发 `change`、`click`、`focus`、`blur`、`mouseenter`、`mouseleave` 和 `update:checked` 事件，`v-model:checked` 可以使用（[#1441](https://github.com/antdv-next/antdv-next/pull/1441)，[#1445](https://github.com/antdv-next/antdv-next/pull/1445)）
* fix(slider)：拖动范围轨道时不再比鼠标移动得快；拖动被浏览器的原生拖拽打断后，滑块不再继续跟随鼠标；`range.editable` 下按 Delete 或 Backspace 时，删除的是当前聚焦的滑块而不是第一个，并触发 `changeComplete`（[#1461](https://github.com/antdv-next/antdv-next/pull/1461)）
* fix(slider, color-picker)：渲染在 iframe 中时可以正常拖拽（[#1418](https://github.com/antdv-next/antdv-next/pull/1418)，[#1429](https://github.com/antdv-next/antdv-next/pull/1429)）；在 Slider 上按下鼠标右键或中键不再改变数值（[#1429](https://github.com/antdv-next/antdv-next/pull/1429)）；设置 `draggableTrack` 时，拖动轨道不再产生 `0.30000000000000004` 这样的小数（[#1418](https://github.com/antdv-next/antdv-next/pull/1418)）
* fix(rate)：开启 `allowHalf` 时，在 Safari 等 WebKit 浏览器中按 Enter 不再少选半颗星（[#1461](https://github.com/antdv-next/antdv-next/pull/1461)）
* fix(table)：多个可排序列的 `onHeaderCell` 返回同一个对象时，点击一列不再同时触发其他列的排序（#60272，[#1425](https://github.com/antdv-next/antdv-next/pull/1425)）；表格内容滚动时会触发 `scroll` 事件，虚拟滚动下只有垂直滚动会触发（[#1405](https://github.com/antdv-next/antdv-next/pull/1405)）。注意：以前监听了 `scroll` 但从未触发的回调，现在滚动时会执行
* fix(tag)：没有设置 `closable` 和 `closeIcon` 的 Tag 会跟随 ConfigProvider 的 `tag.closable` 和 `tag.closeIcon`（[#1417](https://github.com/antdv-next/antdv-next/pull/1417)）。注意：已经配置了其中任意一项的项目，包括只用 `tag.closeIcon` 自定义图标的，升级后这些 Tag 会显示关闭按钮，不需要时请设置 `:closable="false"`
* fix(pagination)：开启 `responsive` 后，窄屏下没有设置尺寸的分页恢复为小尺寸，包括每页条数选择器（#60246，[#1412](https://github.com/antdv-next/antdv-next/pull/1412)）；ConfigProvider 的 `pagination` 支持 `totalBoundaryShowSizeChanger`，并补充 `classes` 和 `styles` 的类型（[#1460](https://github.com/antdv-next/antdv-next/pull/1460)）
* fix(popover, popconfirm)：默认插槽有多个子节点时全部渲染，并包裹在一个 `span` 中，不再只显示第一个（[#1456](https://github.com/antdv-next/antdv-next/pull/1456)）；Popover 的 PurePanel 支持 `title` 插槽（[#1457](https://github.com/antdv-next/antdv-next/pull/1457)）
* fix(popconfirm)：点击气泡的箭头和内边距时，也会触发 `popupClick`（#59440，[#1454](https://github.com/antdv-next/antdv-next/pull/1454)）；`okText` 或 `cancelText` 为空字符串时显示语言包中的默认文案，不再是空白按钮（[#1439](https://github.com/antdv-next/antdv-next/pull/1439)）
* fix(dropdown, select, tooltip)：弹层打开后触发元素被隐藏时，弹层不再跳到左上角，与触发元素匹配的宽度也不再丢失（[#1429](https://github.com/antdv-next/antdv-next/pull/1429)）
* fix(dropdown)：`popupRender` 返回多个根节点（例如菜单前还有标题）时，Tab 和 `autoFocus` 可以聚焦到菜单，在弹出的子菜单中按 Esc 不再关闭整个下拉（[#1418](https://github.com/antdv-next/antdv-next/pull/1418)）
* fix(modal, drawer, notification)：`closable` 为 `null` 时视为没有设置，会跟随 ConfigProvider 的 `closable`，不再强制显示关闭按钮（[#1407](https://github.com/antdv-next/antdv-next/pull/1407)）
* fix(drawer)：设置 `forceRender` 的抽屉在隐藏时不再响应 Esc，不再影响其他抽屉用 Esc 关闭，也不再锁住页面滚动（[#1403](https://github.com/antdv-next/antdv-next/pull/1403)）
* fix(select)：使用 `fieldNames.value` 时，打开下拉会定位到已选中的选项，选满 `maxCount` 后仍可用键盘取消已选项，`aria-selected` 也与选中状态一致（[#1403](https://github.com/antdv-next/antdv-next/pull/1403)）
* fix(mentions)：在 `@` 后输入邮箱地址时保留完整的搜索文本，不再从第二个 `@` 重新开始搜索（[#1418](https://github.com/antdv-next/antdv-next/pull/1418)）
* fix(input-number)：在步进按钮上按下鼠标右键或中键不再改变数值（[#1403](https://github.com/antdv-next/antdv-next/pull/1403)）
* fix(virtual-list)：在触屏上滚动虚拟列表时，再次触摸可以停止惯性滚动（[#1403](https://github.com/antdv-next/antdv-next/pull/1403)）
* fix(upload)：`onRemove` 返回的 Promise 被拒绝时，不再产生未处理的 Promise 异常，文件仍然保留（#60213，[#1421](https://github.com/antdv-next/antdv-next/pull/1421)）
* fix(typography)：Text、Title、Paragraph 和 Link 的 `edit:start`、`edit:change`、`edit:cancel` 和 `edit:end` 事件可以正常触发（[#1416](https://github.com/antdv-next/antdv-next/pull/1416)）；`editable.tooltip` 不是字符串时，编辑按钮的 `aria-label` 使用语言包中的文案，不再为空（#60172，[#1422](https://github.com/antdv-next/antdv-next/pull/1422)）
* fix(grid)：Row 的 `gutter` 支持 `2rem`、`1vw` 等带单位的字符串，也可以用在数组形式中，不再被忽略或触发 prop 类型告警（[#1398](https://github.com/antdv-next/antdv-next/pull/1398)）。注意：以前不生效的带单位字符串现在会应用为间距，负数的水平间距会给 Row 加上左右外边距，布局可能变化
* fix(masonry)：`gutter` 为数组且垂直间距为 `0` 时按 `0` 处理，不再变成水平间距的值（[#1381](https://github.com/antdv-next/antdv-next/pull/1381)）。注意：已经写成 `[8, 0]` 这种形式的瀑布流，垂直间距会消失
* fix(card)：`tabProps` 中的 `tabBarExtraContent` 生效，Card 自身的 `tabBarExtraContent` 属性和插槽优先（#59688，[#1436](https://github.com/antdv-next/antdv-next/pull/1436)）。注意：以前设置了但没有生效的内容现在会显示
* fix(skeleton)：`avatar`、`title` 和 `paragraph` 中设置的 `style` 不再被 `styles` 中的同名样式覆盖（#60302，[#1438](https://github.com/antdv-next/antdv-next/pull/1438)）。注意：两处同时设置了同一个样式时，外观可能变化
* fix(space)：`classes.item` 变化时子元素不再重新挂载，其中的输入框不会丢失焦点（#60295，[#1435](https://github.com/antdv-next/antdv-next/pull/1435)）
* fix(progress)：使用 `steps` 时，部分百分比不再因浮点误差少亮一格，例如 50 格的 29% 现在亮 15 格，不再是 14 格；`rounding` 为 `Math.ceil` 时也不再多亮一格（#60219，[#1411](https://github.com/antdv-next/antdv-next/pull/1411)）
* fix(progress)：环形进度条的渐变按百分比排序，与 `strokeColor` 中的书写顺序无关；与百分比一起传入的 `direction` 会被忽略，不再使渐变失效（[#1418](https://github.com/antdv-next/antdv-next/pull/1418)）
* fix(modal, transfer, input, auto-complete)：函数形式的 `classes` 和 `styles` 可以拿到继承的值：Modal 的 `centered`（#60330，[#1452](https://github.com/antdv-next/antdv-next/pull/1452)），Transfer 的 `status`（#60301，[#1437](https://github.com/antdv-next/antdv-next/pull/1437)），Input.Search 和 Input.OTP 的 `size` 和 `disabled`（#60239，[#1426](https://github.com/antdv-next/antdv-next/pull/1426)），AutoComplete 的 `size`、`disabled`、`status` 和 `variant`（#60256，[#1394](https://github.com/antdv-next/antdv-next/pull/1394)）
* fix(message)：`message.success`、`message.error` 等方法的参数会进行类型检查，不再等同于 `any`（[#1383](https://github.com/antdv-next/antdv-next/pull/1383)）。注意：以前没有报错的错误参数，例如拼错的属性名，现在会报类型错误
* fix(button)：`ButtonProps` 补充原生 `button` / `a` 的属性和事件类型，在 TSX 中使用 `onMouseenter`、`onFocus` 等不再报类型错误（[#1384](https://github.com/antdv-next/antdv-next/pull/1384)）
* fix(slider)：在模板中传入 `aria-*`、`data-*` 等额外属性时不再报类型错误（[#1400](https://github.com/antdv-next/antdv-next/pull/1400)）
* fix(cssinjs)：StyleProvider 设置了页面内的 `container` 时，其中的 `@layer` 和动画样式不再因为再次调用 `createCache()` 被移到 `document.head` 或被删除（[#1431](https://github.com/antdv-next/antdv-next/pull/1431)）
* fix(locale)：修正 ar_EG 的表单校验、Table 排序和选择菜单、Typography 以及 Upload 上传失败的文案（#60258，#60312，[#1391](https://github.com/antdv-next/antdv-next/pull/1391)，[#1447](https://github.com/antdv-next/antdv-next/pull/1447)）；修正 az_AZ 中 Table 和 Transfer 的选择操作、Transfer 的条目单位，以及 TimePicker 范围选择的占位文案（#60318，#60319，[#1449](https://github.com/antdv-next/antdv-next/pull/1449)，[#1450](https://github.com/antdv-next/antdv-next/pull/1450)）
* fix(locale)：az_AZ 补充 Pagination 每页条数选择框的无障碍名称翻译（[#1461](https://github.com/antdv-next/antdv-next/pull/1461)）

**⚡ 性能 Performance**

* perf：相同配置下的组件实例共用样式记录，并减少多余的渲染。在生产构建的 53 个测试场景中，挂载约快 15%，父组件更新时约快 20%；包含 150 条动态的页面，挂载从 421 ms 降到 333 ms，内存从 57 MB 降到 42 MB（[#1386](https://github.com/antdv-next/antdv-next/pull/1386)，[#1403](https://github.com/antdv-next/antdv-next/pull/1403)）
* perf(button, checkbox, radio, switch, rate, space, alert, descriptions, modal, drawer, tooltip)：父组件更新时减少多余的渲染，例如每个 Checkbox、Radio 和 Space 从 3 次减为 1 次，Modal 和 Drawer 从 7 次减为 3 次（[#1386](https://github.com/antdv-next/antdv-next/pull/1386)）
* perf(date-picker, time-picker)：值变化时减少重复渲染，同时更新 50 个 RangePicker 约快 48%（[#1386](https://github.com/antdv-next/antdv-next/pull/1386)，[#1403](https://github.com/antdv-next/antdv-next/pull/1403)）
* perf(form)：Form 的配置变化时，只更新用到该配置的 FormItem，不再更新全部表单项（[#1386](https://github.com/antdv-next/antdv-next/pull/1386)）
* perf(table)：嵌套筛选项较多时，减少收集筛选值的开销（#60268，[#1409](https://github.com/antdv-next/antdv-next/pull/1409)）
* perf(avatar)：`size` 不是响应式对象时不再监听断点（#60267，[#1396](https://github.com/antdv-next/antdv-next/pull/1396)）

**📖 文档 Documentation**

* docs(form)：动态列表示例改用稳定的行 key，增删行不会再把报错带到其他行；弹窗表单示例再次打开时恢复初始值；修复注册和动态规则示例；补充 `setFields`、`setFieldValue` 和 `setFieldsValue` 的校验说明（[#1441](https://github.com/antdv-next/antdv-next/pull/1441)）
* docs：补充 Input、TextArea、Input.OTP、Select、AutoComplete、TreeSelect、Carousel、DatePicker、TimePicker 和 Mentions 缺失的 ref 方法和属性说明，如 `scrollTo` 和 `nativeElement`（#60254，#60270，#60271，#60287，[#1392](https://github.com/antdv-next/antdv-next/pull/1392)，[#1413](https://github.com/antdv-next/antdv-next/pull/1413)，[#1423](https://github.com/antdv-next/antdv-next/pull/1423)，[#1433](https://github.com/antdv-next/antdv-next/pull/1433)）
* docs：修正 Row `align` 的默认值为 `stretch`，补充 DirectoryTree `blockNode` 和 `showIcon` 的默认值、CheckableTag 的 `disabled`、Table `sticky` 的 `offsetSummary`，以及 Transfer `onItemSelectAll` 的 `'replace'` 用法（#60212，#60231，#60243，#60285，#60315，[#1393](https://github.com/antdv-next/antdv-next/pull/1393)，[#1410](https://github.com/antdv-next/antdv-next/pull/1410)，[#1414](https://github.com/antdv-next/antdv-next/pull/1414)，[#1432](https://github.com/antdv-next/antdv-next/pull/1432)，[#1448](https://github.com/antdv-next/antdv-next/pull/1448)）
* docs(table, tree, typography, upload)：Table 的 `onRow` / `onHeaderRow`、Upload 的 `onRemove`，以及 Typography `editable` 和 `ellipsis` 的回调改列为属性，不再列为事件；修正 Tree 拖拽事件的名称，补充 `doubleClick` 事件；修正 Typography `editable.maxLength` 的拼写和 `expand` 事件的参数顺序（[#1406](https://github.com/antdv-next/antdv-next/pull/1406)）
* docs(tree)：文档中不生效的 `filterAntTreeNode` 改为 `filterTreeNode`，类型中将 `filterAntTreeNode` 标记为废弃（#60242，[#1424](https://github.com/antdv-next/antdv-next/pull/1424)）
* docs(mentions)：自适应高度示例改为最多增高到四行，并说明 `:rows="1"` 时仍可输入多行文本（#60245，[#1395](https://github.com/antdv-next/antdv-next/pull/1395)）
* docs(site)：新增圣诞（`/christmas`）和元旦（`/new-year`）彩蛋页，节日期间站点会飘雪或放烟花（[#1389](https://github.com/antdv-next/antdv-next/pull/1389)，[#1390](https://github.com/antdv-next/antdv-next/pull/1390)，[#1404](https://github.com/antdv-next/antdv-next/pull/1404)，[#1428](https://github.com/antdv-next/antdv-next/pull/1428)）；1024 控制台彩蛋只在程序员节当天输出

**🛠 重构与维护 Refactor & Maintenance**

* chore(sync)：ant-design 上游跟踪推进到 `a16567025`

**🧰 基础设施与依赖 Infrastructure & Dependencies**

* chore(deps)：升级 `@antdv-next/cssinjs` 至 1.3.0
* chore(deps)：升级 `@v-c/*`，其中 `@v-c/table` 升至 1.3.18、`@v-c/picker` 升至 1.7.12、`@v-c/select` 升至 1.3.11、`@v-c/slider` 升至 1.1.17、`@v-c/trigger` 升至 1.1.16（[#1403](https://github.com/antdv-next/antdv-next/pull/1403)，[#1418](https://github.com/antdv-next/antdv-next/pull/1418)，[#1429](https://github.com/antdv-next/antdv-next/pull/1429)，[#1461](https://github.com/antdv-next/antdv-next/pull/1461)）
* chore(deps)：升级 `es-toolkit` 至 1.53.1，消除 GHSA-mc5p-3gj7-h877 的安全审计告警（[#1401](https://github.com/antdv-next/antdv-next/pull/1401)）

## V1.8.7

发布日期：2026-12-22

本次是补丁版本，以性能优化和问题修复为主。大数据量下 Table 的勾选、筛选和编辑，Menu 的悬停等交互只更新变化的部分，耗时明显减少；Image 在打开预览时才加载预览原图。Affix 在临界位置不再反复切换，Slider 不再因 `pushable` 卡死，弹层在较窄的容器中不再错位和抖动。升级前请留意：内容里读取的非响应式数据，不再因为悬停、滚动或操作其他项而顺带刷新；Transfer 的 `classes.source` 和 `classes.target` 现在会生效；TreeSelect 在 `treeCheckStrictly` 下，`change` 事件会保留半选的值；Listy 同时传入 `itemRender` 属性和插槽时以插槽为准。同时包含一批从 Ant Design 同步的修复。

**✨ 新功能 Features**

* feat(mentions)：Mentions 新增 `pressEnter`、`keydown`、`keyup`、`input`、`clear` 和 `resize` 事件（[#1360](https://github.com/antdv-next/antdv-next/pull/1360)）

**🐞 问题修复 Fixes**

* fix(affix)：滚动到临界位置时不再在固定和取消固定之间反复切换；内容是纯文本或有多个根节点的组件时不再报错，并能正常固定（[#1380](https://github.com/antdv-next/antdv-next/pull/1380)）。注意：内容带外边距时，固定后下方内容不再跳动，为此做过补偿的页面需要检查
* fix(slider)：设置 `pushable` 且有刻度超出 `min` / `max` 时，点击、拖动或按方向键不再卡死页面；`step` 为 `null` 时只停在刻度上（[#1380](https://github.com/antdv-next/antdv-next/pull/1380)）；`change`、`update:value` 和 `changeComplete` 的参数类型按 `range` 区分单值和数组（[#1362](https://github.com/antdv-next/antdv-next/pull/1362)）
* fix(select, dropdown, tooltip)：弹层在较窄的容器中，或靠近容器右边缘时，不再错位和抖动（[#1380](https://github.com/antdv-next/antdv-next/pull/1380)）
* fix(table)：`onCell` 中小写的 `onMouseenter` 和 `onMouseleave` 每次只触发一遍（[#1380](https://github.com/antdv-next/antdv-next/pull/1380)）
* fix(tree-select)：`treeCheckStrictly` 下，`change` 事件不再丢失半选的值，`extra.preValue` 为变化前的值；已选节点从 `treeData` 移除后，保留原来的标签而不是显示原始值（[#1380](https://github.com/antdv-next/antdv-next/pull/1380)）
* fix(transfer)：`classes.source` 和 `classes.target` 生效（[#1380](https://github.com/antdv-next/antdv-next/pull/1380)）。注意：以前设置了但没有生效的类名现在会应用，外观可能变化
* fix(upload)：图片列表的缩略图生成后立即显示（[#1380](https://github.com/antdv-next/antdv-next/pull/1380)）；UploadDragger 补充事件监听器的类型（[#1361](https://github.com/antdv-next/antdv-next/pull/1361)）
* fix(message)：PurePanel 恢复背景、圆角和阴影等卡片样式（[#1372](https://github.com/antdv-next/antdv-next/pull/1372)）
* fix(menu)：MenuItem 和 SubMenu 的事件声明为 emits，并导出 `MenuItemEmits` 和 `SubMenuEmits` 类型（[#1369](https://github.com/antdv-next/antdv-next/pull/1369)）；菜单项变为禁用后不再响应悬停（[#1353](https://github.com/antdv-next/antdv-next/pull/1353)）
* fix(listy)：`itemRender` 属性和插槽都没有传入时不再报错，直接渲染数据项；同时传入时以插槽为准（[#1358](https://github.com/antdv-next/antdv-next/pull/1358)）
* fix(segmented, mentions)：函数形式的 `classes` 和 `styles` 可以拿到从 ConfigProvider 继承的尺寸（#60207，#60240，[#1366](https://github.com/antdv-next/antdv-next/pull/1366)，[#1367](https://github.com/antdv-next/antdv-next/pull/1367)）；Segmented 自身的 `prefixCls` 生效（[#1359](https://github.com/antdv-next/antdv-next/pull/1359)）
* fix(cssinjs)：`genStyleHooks` 的 `getDefaultToken` 传入对象时，对象不再被改写，样式不再失效（[#1380](https://github.com/antdv-next/antdv-next/pull/1380)）
* fix(types)：可以从包主入口导入 Tag 和 Skeleton 及其子组件的类型（[#1371](https://github.com/antdv-next/antdv-next/pull/1371)）
* fix(locale)：补充 tr_TR、fi_FI、hi_IN 和 az_AZ 的 OTP 输入格文案，以及 az_AZ 的清除按钮文案（#60223，#60238，[#1363](https://github.com/antdv-next/antdv-next/pull/1363)，[#1375](https://github.com/antdv-next/antdv-next/pull/1375)）；修正 tr_TR 中 Table 和 Transfer 容易误解为删除数据的文案（#60237，[#1374](https://github.com/antdv-next/antdv-next/pull/1374)）

**⚡ 性能 Performance**

* perf(table)：勾选、筛选、展开和横向滚动时只更新变化的行和单元格，数据量大时效果明显：1000 行时，勾选一行约快 85%，筛选状态下编辑一行约快 95%（[#1380](https://github.com/antdv-next/antdv-next/pull/1380)）；排序和筛选时，悬停状态没有变化的单元格不再重新渲染（[#1353](https://github.com/antdv-next/antdv-next/pull/1353)）
* perf(menu)：悬停、选中和展开时只更新状态变化的菜单项，200 项时悬停约快 90%（[#1380](https://github.com/antdv-next/antdv-next/pull/1380)）
* perf(image)：打开预览时才加载预览原图（[#1380](https://github.com/antdv-next/antdv-next/pull/1380)）。注意：第一次打开大图时可能看到加载过程
* perf(date-picker, time-picker)：减少悬停、挂载和更新的开销，面板在首次打开时才生成（[#1352](https://github.com/antdv-next/antdv-next/pull/1352)，[#1353](https://github.com/antdv-next/antdv-next/pull/1353)，[#1380](https://github.com/antdv-next/antdv-next/pull/1380)）
* perf(select, tree-select, cascader, tree)：下拉打开时才处理选项，已选项改用索引查找（[#1380](https://github.com/antdv-next/antdv-next/pull/1380)）；树更新时，状态没有变化的节点不再重新渲染（[#1352](https://github.com/antdv-next/antdv-next/pull/1352)，[#1353](https://github.com/antdv-next/antdv-next/pull/1353)）
* perf(config-provider)：组件只在自己用到的配置变化时更新，内联 `theme` 的内容没有变化时不再触发更新，切换主题约快 20%（[#1380](https://github.com/antdv-next/antdv-next/pull/1380)）
* perf(cssinjs)：组件全部卸载后再次挂载时复用已生成的样式，例如切换路由后返回（[#1380](https://github.com/antdv-next/antdv-next/pull/1380)）
* perf(splitter, collapse, masonry, slider, carousel)：拖动、展开、重新布局和切换时，不再重新渲染没有变化的内容（[#1380](https://github.com/antdv-next/antdv-next/pull/1380)）
* perf(form)：重置字段时只写入变化的值（[#1380](https://github.com/antdv-next/antdv-next/pull/1380)）；没有监听 `fieldsChange` 时不再生成全部字段的数据（[#1352](https://github.com/antdv-next/antdv-next/pull/1352)）
* perf(transfer, checkbox)：勾选时只更新变化的选项（[#1380](https://github.com/antdv-next/antdv-next/pull/1380)），选项较多时计算按钮状态和排序更快（#60202，#60229，[#1376](https://github.com/antdv-next/antdv-next/pull/1376)，[#1377](https://github.com/antdv-next/antdv-next/pull/1377)）
* perf(grid)：Row 没有使用响应式的 `align`、`justify` 或 `gutter` 时不再监听断点（#60200，[#1378](https://github.com/antdv-next/antdv-next/pull/1378)），同时挂载的组件共用断点监听（[#1380](https://github.com/antdv-next/antdv-next/pull/1380)）
* perf(button, radio, switch, tag, modal, tabs, upload, anchor, statistic, notification)：减少多余的渲染（[#1352](https://github.com/antdv-next/antdv-next/pull/1352)，[#1353](https://github.com/antdv-next/antdv-next/pull/1353)，[#1380](https://github.com/antdv-next/antdv-next/pull/1380)）

**📖 文档 Documentation**

* docs：修正 ColorPicker、Message、Image 和 TimePicker 的类型说明，补充 Anchor、Input、Skeleton、Steps 和 Drawer 缺失的 API 说明（[#1350](https://github.com/antdv-next/antdv-next/pull/1350)，[#1356](https://github.com/antdv-next/antdv-next/pull/1356)，[#1364](https://github.com/antdv-next/antdv-next/pull/1364)，[#1365](https://github.com/antdv-next/antdv-next/pull/1365)，[#1373](https://github.com/antdv-next/antdv-next/pull/1373)）
* docs(divider)：示例改用 `vertical` 和 `start` / `end` 写法（[#1355](https://github.com/antdv-next/antdv-next/pull/1355)）
* docs：修复文档站中 Table 粘性表头示例不吸顶的问题
* docs(blog)：新增介绍 Vane 的博客（[#1354](https://github.com/antdv-next/antdv-next/pull/1354)）

**🛠 重构与维护 Refactor & Maintenance**

* chore(sync)：ant-design 上游跟踪推进到 `bc322562c`

**🧰 基础设施与依赖 Infrastructure & Dependencies**

* chore(deps)：升级 `@antdv-next/cssinjs` 至 1.2.2
* chore(deps)：升级 `@v-c/*`，其中 `@v-c/table` 升至 1.3.17、`@v-c/menu` 升至 1.4.13、`@v-c/picker` 升至 1.7.11、`@v-c/select` 升至 1.3.10、`@v-c/trigger` 升至 1.1.15（[#1353](https://github.com/antdv-next/antdv-next/pull/1353)，[#1380](https://github.com/antdv-next/antdv-next/pull/1380)）

## V1.8.6

发布日期：2026-12-19

本次是补丁版本，以问题修复和性能优化为主。RangePicker 输入日期后离开会提交新值，不再显示新日期而值仍是旧的。大量组件的插槽、选项和列在后续变化时会正常更新，服务端渲染的应用中共用的图标不再只显示一次。Radio.Group 支持对象类型的选项值，Form 的 `setFieldsValue` 不再改动传入的对象。升级前请留意：Image 的 `fallback` 插槽已移除，`XxxEmits` 改为类型别名，Table 的单元格插槽不再作用于勾选列和展开列，Listy 的 `itemRender` 插槽不再提供 `index`，DatePicker 一次失焦只触发一次 `blur`。同时包含一批从 Ant Design 同步的修复。

**✨ 新功能 Features**

* feat(input)：Input.OTP 新增 `autoComplete`，用于设置每个输入格的 `autocomplete`，例如 `one-time-code` 可以自动填入短信验证码（[#1333](https://github.com/antdv-next/antdv-next/pull/1333)）

**🐞 问题修复 Fixes**

* fix(date-picker)：RangePicker 输入日期后点击外部或按 Tab 离开会提交新区间，不再显示新日期而值仍是旧的；校验不通过、或受控时父组件没有接受的日期，离开后恢复为已提交的值（[#1347](https://github.com/antdv-next/antdv-next/pull/1347)，[#1348](https://github.com/antdv-next/antdv-next/pull/1348)）；DatePicker 和 RangePicker 一次失焦只触发一次 `blur`，焦点从清除按钮离开时会关闭面板（[#1348](https://github.com/antdv-next/antdv-next/pull/1348)）；RangePicker 切换输入框或从外部再次进入时，焦点和输入的文字不再跑到另一个输入框（[#1307](https://github.com/antdv-next/antdv-next/pull/1307)，[#1310](https://github.com/antdv-next/antdv-next/pull/1310)）
* fix(image)：移除 `fallback` 插槽，它会把内容渲染成 `src="[object Object]"`（[#1291](https://github.com/antdv-next/antdv-next/pull/1291)）。注意：这是不兼容改动，请改用 `fallback` 属性
* fix(image)：Image.PreviewGroup 中的图片使用 `placeholder` 插槽、内联 `preview` 对象或每次渲染都变化的 `src` 时页面不再卡死，错过 load 事件后占位不再盖住已加载的图片（[#1294](https://github.com/antdv-next/antdv-next/pull/1294)）；设置 `fallback` 后 `error` 事件正常触发，上报的是加载失败的地址（[#1307](https://github.com/antdv-next/antdv-next/pull/1307)）；加载过程中才加上的 `placeholder` 可以显示（[#1279](https://github.com/antdv-next/antdv-next/pull/1279)）；`actionsRender` 插槽生效，`imageRender` 插槽类型包含渲染参数（[#1276](https://github.com/antdv-next/antdv-next/pull/1276)，[#1295](https://github.com/antdv-next/antdv-next/pull/1295)）
* fix(table)：`bodyCell`、`headerCell`、`expandedRowRender`、`filterIcon`、`filterDropdown` 插槽后续新增或替换时会刷新（[#1266](https://github.com/antdv-next/antdv-next/pull/1266)），`columns` 变化后 `bodyCell` 不再显示旧的标题和自定义字段（[#1268](https://github.com/antdv-next/antdv-next/pull/1268)）；带 `sorter` 或筛选的列，`bodyCell` 和 `headerCell` 中的 `column.title` 是原本的标题，不再是带控件的表头内容（[#1267](https://github.com/antdv-next/antdv-next/pull/1267)，[#1274](https://github.com/antdv-next/antdv-next/pull/1274)）。注意：`headerCell` 需要保留排序和筛选图标时请渲染 `text`
* fix(table)：`bodyCell`、`headerCell` 和 `transformCellText` 不再作用于勾选列和展开列（[#1317](https://github.com/antdv-next/antdv-next/pull/1317)）。注意：要自定义这些列，请改用 `rowSelection.renderCell`、`rowSelection.columnTitle` 或 `expandable.columnTitle`
* fix(table)：数字、布尔类型的 `defaultFilteredValue` 排序后不再丢失，并区分 `0` 与 `'0'` 这类筛选值（#59926，[#1316](https://github.com/antdv-next/antdv-next/pull/1316)）；`dataIndex` 为 0 的列保留排序和筛选状态（#60191，[#1343](https://github.com/antdv-next/antdv-next/pull/1343)）；`preserveSelectedRowKeys` 搭配 `checkStrictly: false` 时，未加载记录的已选 key 不再丢失，回调中不再出现 `undefined` 行（#59856，[#1314](https://github.com/antdv-next/antdv-next/pull/1314)）；Shift 批量选择时 `onSelectMultiple` 上报正确的选中方向（#59967，[#1283](https://github.com/antdv-next/antdv-next/pull/1283)）
* fix：Badge、BackTop、Breadcrumb、Collapse、Descriptions、Drawer、Modal、Table、Tabs、Tag、Timeline、Transfer 和 Pagination 的插槽新增、移除或替换后内容会更新（[#1266](https://github.com/antdv-next/antdv-next/pull/1266)，[#1276](https://github.com/antdv-next/antdv-next/pull/1276)）；TreeSelect 的子节点、Timeline 的 `pending` / `pendingDot`、InputNumber 的 `addonBefore` / `addonAfter` 和 MenuItem 的 `extra` 插槽可以渲染（[#1276](https://github.com/antdv-next/antdv-next/pull/1276)）
* fix：Select、AutoComplete、Tree、DirectoryTree 以子节点传入的选项或节点，在文字或 `disabled` 变化后会更新；`a-select-opt-group` 不再丢失选项，`a-mentions-option` 可以显示；Input 的 `clearIcon` 插槽会更新（[#1278](https://github.com/antdv-next/antdv-next/pull/1278)）；Listy、Tree、QRCode、Carousel 在 props 或插槽变化后会更新（[#1268](https://github.com/antdv-next/antdv-next/pull/1268)，[#1318](https://github.com/antdv-next/antdv-next/pull/1318)）
* fix(ssr)：服务端渲染的应用中，多处共用的图标，以及 Menu、Select、TreeSelect、Tree、Cascader、Tabs 标签里的图标和组件不再只显示一次（[#1317](https://github.com/antdv-next/antdv-next/pull/1317)，[#1318](https://github.com/antdv-next/antdv-next/pull/1318)）；Table 的行和单元格保留 class，Dropdown 设置 `open` 时不再报错，多个渐变圆环 Progress 不再共用同一个渐变（[#1318](https://github.com/antdv-next/antdv-next/pull/1318)）；TextArea 不再输出 `defaultvalue` 属性（[#1323](https://github.com/antdv-next/antdv-next/pull/1323)）；Listy 使用 `itemRender` 插槽时不再报错，注意：该插槽不再提供 `index`（[#1317](https://github.com/antdv-next/antdv-next/pull/1317)）
* fix(form)：`setFieldsValue` 不再原地修改对象类型的字段值，传给 Radio、Select 的选项对象不会被改动（[#1336](https://github.com/antdv-next/antdv-next/pull/1336)）；`scrollToFirstError` 为 `false` 时不再滚动，没有 help、校验信息和 extra 时不再渲染空的 `.ant-form-item-additional`（[#1269](https://github.com/antdv-next/antdv-next/pull/1269)）；ConfigProvider 的 `form.variant` 应用到表单项（#59442，[#1302](https://github.com/antdv-next/antdv-next/pull/1302)）；Form.Item 保留控件自身的 `aria-describedby`，并且只引用实际渲染的 help 和 extra（#60096，#60120，[#1270](https://github.com/antdv-next/antdv-next/pull/1270)，[#1326](https://github.com/antdv-next/antdv-next/pull/1326)）
* fix(radio, checkbox)：Radio.Group 的选项值为对象时可以选中，重复点选已选中的项不再触发 `change`（[#1335](https://github.com/antdv-next/antdv-next/pull/1335)），数字与字符串选项值文本相同时 key 不再重复（#60035，[#1249](https://github.com/antdv-next/antdv-next/pull/1249)）；Checkbox.Group 的选项值为对象时不再丢失之前的选择（[#1317](https://github.com/antdv-next/antdv-next/pull/1317)），多个选项共用同一个值时，卸载其中一个不再丢失该值（#59988，[#1285](https://github.com/antdv-next/antdv-next/pull/1285)）
* fix(modal)：Modal.confirm 通过关闭图标、遮罩或 Esc 关闭时 `onCancel` 只触发一次，`update` 传入的 `onCancel` 和 `afterClose` 生效，无动画时 `destroy` 不再报错（[#1266](https://github.com/antdv-next/antdv-next/pull/1266)）；销毁已关闭的 `useModal` 弹窗时不再重复触发 `afterClose`（[#1317](https://github.com/antdv-next/antdv-next/pull/1317)）；Modal 和 Popconfirm 的回调同步抛错后，按钮可以再次点击（[#1298](https://github.com/antdv-next/antdv-next/pull/1298)）
* fix(notification, message)：用相同的 `key` 和 `duration` 更新时会重新计时（[#1307](https://github.com/antdv-next/antdv-next/pull/1307)）；悬停中的通知被更新时保持暂停（[#1331](https://github.com/antdv-next/antdv-next/pull/1331)）；`useNotification` 使用 contextHolder 外层 ConfigProvider 的 `closeIcon`（#59858，[#1287](https://github.com/antdv-next/antdv-next/pull/1287)）
* fix(upload)：`beforeUpload` 返回 `false` 时 `change` 中的文件保留 `webkitRelativePath` 和 `lastModified`（[#1248](https://github.com/antdv-next/antdv-next/pull/1248)）；`maxCount` 为 1 时，批量选择中被替换掉的文件不再触发 `change`（#59925，[#1299](https://github.com/antdv-next/antdv-next/pull/1299)）；读取本地 GIF、SVG 失败时缩略图会正常结束（[#1286](https://github.com/antdv-next/antdv-next/pull/1286)）；`accept` 中的 MIME 类型忽略大小写（[#1331](https://github.com/antdv-next/antdv-next/pull/1331)），`headers` 中任意大小写的 `X-Requested-With` 都会覆盖或关闭默认值（[#1347](https://github.com/antdv-next/antdv-next/pull/1347)）；`UploadProps` 恢复泛型（[#1284](https://github.com/antdv-next/antdv-next/pull/1284)）
* fix(color-picker)：把渐变色标拖出色条或拖过另一个色标时，不再误删或抓错色标（[#1317](https://github.com/antdv-next/antdv-next/pull/1317)）；禁用时取消正在进行的拖拽（[#1331](https://github.com/antdv-next/antdv-next/pull/1331)）；RTL 下面板滑块不再被镜像（[#1305](https://github.com/antdv-next/antdv-next/pull/1305)）；预设的 `label` 传函数时正常渲染，不再显示函数源码（[#1306](https://github.com/antdv-next/antdv-next/pull/1306)）；预设颜色的类型支持渐变色（[#1308](https://github.com/antdv-next/antdv-next/pull/1308)）
* fix(input)：Input.OTP 的 `separator` 函数接收到的是序号，不再是对象（[#1319](https://github.com/antdv-next/antdv-next/pull/1319)）；Input.OTP、Input.Password、Input.Search 的 ref 补齐 `focus`、`blur`、`select`、`setSelectionRange`、`nativeElement` 中缺少的成员（[#1309](https://github.com/antdv-next/antdv-next/pull/1309)，[#1321](https://github.com/antdv-next/antdv-next/pull/1321)）；TextArea 的 `focus` 支持 `cursor` 等选项（[#1320](https://github.com/antdv-next/antdv-next/pull/1320)）
* fix(input-number)：传入 `onMouseOut` 等事件监听时不再在每次触发时报错（[#1339](https://github.com/antdv-next/antdv-next/pull/1339)）；通过 Shift+Tab 离开后不再按 Shift 步长调整（[#1331](https://github.com/antdv-next/antdv-next/pull/1331)）
* fix(slider)：变更事件不再重复触发（[#1268](https://github.com/antdv-next/antdv-next/pull/1268)）；开启 `draggableTrack` 且有禁用的手柄时，按下轨道不再移动可用的手柄（[#1294](https://github.com/antdv-next/antdv-next/pull/1294)）；`touchcancel` 时结束拖拽，`min` 等于 `max` 时手柄和轨道回到起点（[#1347](https://github.com/antdv-next/antdv-next/pull/1347)）
* fix(tooltip, dropdown)：开启 `tooltip.unique` 后 Tooltip 不再出现不消失、不显示，以及在其他弹层内不出现的问题（[#1318](https://github.com/antdv-next/antdv-next/pull/1318)）；嵌套的 Dropdown 按 Escape 时只关闭一层（[#1307](https://github.com/antdv-next/antdv-next/pull/1307)）；Tooltip、Popover 和 Popconfirm 的 ref 提供 `forcePopupAlign`（[#1317](https://github.com/antdv-next/antdv-next/pull/1317)）
* fix(steps, timeline)：Steps 进度环和 `aria-valuenow` 不再超出 0–100（#60134，[#1300](https://github.com/antdv-next/antdv-next/pull/1300)）；填充样式下自定义图标可见（#60183，[#1342](https://github.com/antdv-next/antdv-next/pull/1342)）；Timeline 不再受 ConfigProvider `steps` 的 class 和 style 影响（#59734，[#1289](https://github.com/antdv-next/antdv-next/pull/1289)）；Steps、Timeline、Collapse、message 和 notification 的标题或内容传函数时正常渲染，不再显示函数源码（[#1317](https://github.com/antdv-next/antdv-next/pull/1317)）
* fix(tree, tree-select)：DirectoryTree 没有选择起点或起点失效时，Shift 多选恢复正常（[#1338](https://github.com/antdv-next/antdv-next/pull/1338)）；TreeSelect 的 `treeDefaultExpandAll` 展开所有层级（[#1268](https://github.com/antdv-next/antdv-next/pull/1268)），使用自定义 `prefixCls` 时下拉树的样式生效（#60027，[#1251](https://github.com/antdv-next/antdv-next/pull/1251)）；Select 和 TreeSelect 的 `focus(options)` 不再忽略参数（[#1318](https://github.com/antdv-next/antdv-next/pull/1318)）
* fix(config-provider)：开启 `theme.zeroRuntime` 时不再注入图标重置的运行时样式（#60040，[#1250](https://github.com/antdv-next/antdv-next/pull/1250)）；`popupMatchSelectWidth` 的类型支持数字，不再触发 Vue 的 prop 类型告警（#60110，[#1263](https://github.com/antdv-next/antdv-next/pull/1263)）
* fix(float-button)：`content` 和 `description` 传渲染函数时正常渲染，不再显示函数源码（[#1244](https://github.com/antdv-next/antdv-next/pull/1244)）；FloatButton 和 BackTop 的 ref 通过 `nativeElement` 返回原生的 button 或 a 元素（[#1280](https://github.com/antdv-next/antdv-next/pull/1280)）
* fix(transfer)：RTL 下传给 `footer`、自定义列表渲染和 `filterOption` 的 `direction`，以及 `notFoundContent` 的顺序不再左右颠倒（#60085，[#1239](https://github.com/antdv-next/antdv-next/pull/1239)）
* fix(tag)：Tag.CheckableTagGroup 切换 `multiple` 时保留已选值，多选模式下 `value` 不是数组时给出警告（#59290，[#1344](https://github.com/antdv-next/antdv-next/pull/1344)）
* fix(spin)：`description` 和 Popconfirm 的 `icon` 为数字 `0` 时可以显示（#59133，[#1328](https://github.com/antdv-next/antdv-next/pull/1328)）；只设置 `tip` 时，语义化 class 和 style 回调能拿到 `props.description`（[#1322](https://github.com/antdv-next/antdv-next/pull/1322)）
* fix(statistic)：`groupSeparator` 中的 `$` 按原样显示（#60198，[#1345](https://github.com/antdv-next/antdv-next/pull/1345)）
* fix(grid)：Row 的响应式 `gutter` 不再匹配任何断点时，会清除之前的间距（[#1304](https://github.com/antdv-next/antdv-next/pull/1304)）
* fix(progress)：堆叠的 Circle 中每段渐变使用各自的遮罩（[#1331](https://github.com/antdv-next/antdv-next/pull/1331)）
* fix(virtual-list)：滚轮事件由嵌套列表处理，或在边缘继续传递时，虚拟列表不再丢弃已经排队的滚动（[#1347](https://github.com/antdv-next/antdv-next/pull/1347)）
* fix(a11y)：Alert 的关闭按钮和 Collapse 的展开图标使用语言包中的文案作为可访问名称（#60104，#59132，[#1315](https://github.com/antdv-next/antdv-next/pull/1315)，[#1301](https://github.com/antdv-next/antdv-next/pull/1301)）；Breadcrumb 的分隔符不再被屏幕阅读器朗读（[#1334](https://github.com/antdv-next/antdv-next/pull/1334)）；Select 没有激活的选项时，`aria-activedescendant` 不再指向不存在的元素（[#1307](https://github.com/antdv-next/antdv-next/pull/1307)）；Collapse 按住 Enter 或 Space 时不再反复切换（[#1294](https://github.com/antdv-next/antdv-next/pull/1294)）
* fix(types)：组件的 `XxxEmits` 改为类型别名，`skipLibCheck: false` 时不再报 TS2344（[#1237](https://github.com/antdv-next/antdv-next/pull/1237)）。注意：如果用 `interface XxxEmits` 做声明合并，需要改用交叉类型；AutoComplete、Cascader、Checkbox、DatePicker、Radio、Rate、Select、Switch、Table、Tag、TimePicker、Tree、TreeSelect 等组件导出 `*Ref` 类型，CheckboxGroup 和 RadioGroup 的 ref 提供 `nativeElement`，RadioButton 的 ref 提供 `focus` / `blur` / `input`（[#1282](https://github.com/antdv-next/antdv-next/pull/1282)，[#1293](https://github.com/antdv-next/antdv-next/pull/1293)）；补上 DatePicker `onKeydown` 和 TreeSelect `focus` 的类型（[#1317](https://github.com/antdv-next/antdv-next/pull/1317)）
* fix(locale)：为 bn_BD 等 41 个语言包补充清除按钮和 OTP 输入格的文案（#60100，#60059，[#1242](https://github.com/antdv-next/antdv-next/pull/1242)，[#1271](https://github.com/antdv-next/antdv-next/pull/1271)）；修正 hi_IN 的文案（#60115，[#1264](https://github.com/antdv-next/antdv-next/pull/1264)），以及 ms_MY 的表单校验和 ColorPicker 文案（#60114，[#1272](https://github.com/antdv-next/antdv-next/pull/1272)）

**⚡ 性能 Performance**

* perf：组件在渲染函数中通过 `toRaw` 读取 props，并缓存 ConfigProvider 的 `prefixCls`，降低重渲染开销（[#1254](https://github.com/antdv-next/antdv-next/pull/1254)，[#1255](https://github.com/antdv-next/antdv-next/pull/1255)，[#1256](https://github.com/antdv-next/antdv-next/pull/1256)，[#1258](https://github.com/antdv-next/antdv-next/pull/1258)，[#1259](https://github.com/antdv-next/antdv-next/pull/1259)，[#1260](https://github.com/antdv-next/antdv-next/pull/1260)）
* perf(table)：减少表头全选框对数据的重复扫描（[#1329](https://github.com/antdv-next/antdv-next/pull/1329)）
* perf(transfer)：数据量大时，查找已选项和 `oneWay` 模式的批量移除更快（#59762，#60157，[#1313](https://github.com/antdv-next/antdv-next/pull/1313)，[#1312](https://github.com/antdv-next/antdv-next/pull/1312)）

**📖 文档 Documentation**

* docs：修正 Flex、FloatButton、Grid、Steps、Table、Tour、Drawer、InputNumber、DatePicker、TimePicker、Masonry 的 API 说明，并补充缺失的默认值（[#1238](https://github.com/antdv-next/antdv-next/pull/1238)，[#1246](https://github.com/antdv-next/antdv-next/pull/1246)，[#1261](https://github.com/antdv-next/antdv-next/pull/1261)，[#1262](https://github.com/antdv-next/antdv-next/pull/1262)，[#1275](https://github.com/antdv-next/antdv-next/pull/1275)，[#1288](https://github.com/antdv-next/antdv-next/pull/1288)，[#1297](https://github.com/antdv-next/antdv-next/pull/1297)，[#1324](https://github.com/antdv-next/antdv-next/pull/1324)，[#1325](https://github.com/antdv-next/antdv-next/pull/1325)，[#1327](https://github.com/antdv-next/antdv-next/pull/1327)，[#1341](https://github.com/antdv-next/antdv-next/pull/1341)）
* docs(theme)：修正 `hashed` 的默认值，并说明自定义 `cssVar.prefix` 时需要 `hashed: true`（[#1317](https://github.com/antdv-next/antdv-next/pull/1317)）

**🛠 重构与维护 Refactor & Maintenance**

* refactor(spin)：`delay` 改用 `setTimeout` 实现，移除 `throttle-debounce` 依赖（#60093，[#1247](https://github.com/antdv-next/antdv-next/pull/1247)）
* refactor：清理 Button、FloatButton 和 Dropdown 中的多余代码（[#1240](https://github.com/antdv-next/antdv-next/pull/1240)，[#1252](https://github.com/antdv-next/antdv-next/pull/1252)，[#1277](https://github.com/antdv-next/antdv-next/pull/1277)）
* chore(sync)：ant-design 上游跟踪推进到 `85c08a1a0`

**🧰 基础设施与依赖 Infrastructure & Dependencies**

* chore(deps)：升级 `@v-c/*`，其中 `@v-c/table` 升至 1.3.14、`@v-c/picker` 升至 1.7.9、`@v-c/select` 升至 1.3.9、`@v-c/image` 升至 1.1.11、`@v-c/trigger` 升至 1.1.12（[#1245](https://github.com/antdv-next/antdv-next/pull/1245)，[#1268](https://github.com/antdv-next/antdv-next/pull/1268)，[#1278](https://github.com/antdv-next/antdv-next/pull/1278)，[#1294](https://github.com/antdv-next/antdv-next/pull/1294)，[#1307](https://github.com/antdv-next/antdv-next/pull/1307)，[#1318](https://github.com/antdv-next/antdv-next/pull/1318)，[#1331](https://github.com/antdv-next/antdv-next/pull/1331)，[#1332](https://github.com/antdv-next/antdv-next/pull/1332)，[#1347](https://github.com/antdv-next/antdv-next/pull/1347)，[#1348](https://github.com/antdv-next/antdv-next/pull/1348)）

## V1.8.5

发布日期：2026-12-08

本次是补丁版本，以问题修复为主。Select 支持自定义搜索图标。ColorPicker 的预设颜色恢复填充显示，在面板中切换格式时会触发 `formatChange`。Steps 派发文档所述的 `change` 事件，Radio 的键盘事件监听可以触发，`date-picker` / `time-picker` 的子路径导出可以正常解析。ConfigProvider 将 `iconPrefixCls` 写入配置上下文，自定义前缀时组件样式指向的图标类名会随之变化，升级前请留意。同时包含一批从 Ant Design 同步的修复。

**✨ 新功能 Features**

* feat(select)：Select 支持通过 `showSearch.searchIcon` 和 ConfigProvider 自定义搜索图标（[#1224](https://github.com/antdv-next/antdv-next/pull/1224)）

**🐞 问题修复 Fixes**

* fix(config-provider)：`iconPrefixCls` 写入配置上下文，`useConfig()` 和嵌套的 ConfigProvider 能拿到配置的值，不再始终是默认的 `anticon`（[#1236](https://github.com/antdv-next/antdv-next/pull/1236)）。注意：组件样式读取的是同一个值，自定义 `iconPrefixCls` 时样式会指向配置的图标类名，不再是 `.anticon`，与 Ant Design 一致
* fix(color-picker)：预设颜色恢复填充显示，不再只剩透明棋盘格，键盘聚焦时显示焦点轮廓（[#1222](https://github.com/antdv-next/antdv-next/pull/1222)）；在面板中切换格式时触发 `formatChange` / `update:format`，`v-model:format` 可以生效，`showText` 的触发器文字跟随所选格式（[#1230](https://github.com/antdv-next/antdv-next/pull/1230)）
* fix(steps)：Steps 派发文档所述的 `change` 事件，`@change.once` 监听可以触发，只绑定 `.once` 监听时步骤项保持可点击（[#1225](https://github.com/antdv-next/antdv-next/pull/1225)）
* fix(radio)：Radio 和 Radio.Button 的 `keydown`、`keypress` 监听可以正常触发（[#1223](https://github.com/antdv-next/antdv-next/pull/1223)）
* fix(date-picker)：TimePicker、WeekPicker 等固定类型的选择器传入 `picker` 属性时保持自身类型；`placeholder` 为 `null` 时回退到语言包的占位符；RangePicker 根节点的类名顺序改为用户类名在前、ConfigProvider 类名在后，与 Ant Design 一致（[#1231](https://github.com/antdv-next/antdv-next/pull/1231)）
* fix(exports)：`antdv-next/date-picker/generate` 指向实际构建出的 `generatePicker` 产物，不再报 `ERR_MODULE_NOT_FOUND`；`antdv-next/date-picker`、`antdv-next/time-picker`、`antdv-next/date-picker/generatePicker`、`antdv-next/date-picker/style` 可以作为子路径引入（[#1227](https://github.com/antdv-next/antdv-next/pull/1227)）
* fix(descriptions)：条目上设置的 `classes.label`、`classes.content` 生效（[#1233](https://github.com/antdv-next/antdv-next/pull/1233)）
* fix(layout)：Sider 设置 `breakpoint="xxxl"` 时在 1920px 以下折叠，不再是 1840px 以下（#60092）
* fix(locale)：优化 id_ID 中 Table 筛选重置、行折叠，以及 Form `required`、日期格式校验的文案（#60084，[#1232](https://github.com/antdv-next/antdv-next/pull/1232)）

**📖 文档 Documentation**

* docs(theme)：修复「定制主题」Algorithm 示例中 `theme` 变量重复声明的问题（#60083，[#1228](https://github.com/antdv-next/antdv-next/pull/1228)）
* docs(listy)：横向滚动示例限制 `max-width: 600px`，保证横向滚动可见（#60081，[#1232](https://github.com/antdv-next/antdv-next/pull/1232)）

**🛠 重构与维护 Refactor & Maintenance**

* chore(sync)：ant-design 上游跟踪推进到 `cbcc26bf6`

**🧰 基础设施与依赖 Infrastructure & Dependencies**

* chore(deps)：升级 `@v-c/trigger` 至 1.1.9。Dropdown 等弹层使用 `bottomRight` 类 placement 且宽度为小数时不再落在半像素上，内容不再偏移约 1px 并发虚（[#1234](https://github.com/antdv-next/antdv-next/pull/1234)）
* ci(deploy)：文档站改为通过 1Panel API 部署

## V1.8.4

发布日期：2026-12-05

本次是补丁版本，以问题修复为主。Input 和 TextArea 支持 `v-model:value.lazy`，可以和 `trim` 搭配使用。Select、DatePicker、Menu、Typography 等组件的根节点能接收父组件 `<style scoped>` 的 scoped id，样式不再静默失效。Checkbox.Group、Radio.Group、Splitter、Upload 的事件改为通过 emit 派发。多选 DatePicker 改为在弹层关闭时提交一次 `change`，升级前请留意。同时包含一批从 Ant Design 同步的修复，以及 `@antdv-next/cssinjs` 1.2.1。

**✨ 新功能 Features**

* feat(input)：Input 和 TextArea 支持 `v-model:value.lazy`。输入过程中不更新绑定值，原生 `change` 事件触发时再提交；与 `trim` 一起使用（`v-model:value.trim.lazy`）时可以正常输入结尾空格（[#1208](https://github.com/antdv-next/antdv-next/pull/1208)）

**🐞 问题修复 Fixes**

* fix(date-picker)：多选 DatePicker 不再在每次点选时提交，也不再重复触发 `change`：点选期间只触发 `calendarChange`，`change` / `update:value` 在弹层关闭时提交一次，清空只触发一次 `null`，与 Ant Design 一致（[#1215](https://github.com/antdv-next/antdv-next/pull/1215)）。注意：依赖点选即触发 `change` 的写法需要改为监听 `calendarChange`
* fix(calendar, date-picker)：Calendar、DatePicker、RangePicker、TimePicker 的 `locale` 只传部分字段时与 ConfigProvider 的 locale 深合并，不再报错或丢失未覆盖的字段（[#1182](https://github.com/antdv-next/antdv-next/pull/1182)）；Calendar `cellRender`、`fullCellRender` 的 `info` 参数类型改为 `CellRenderInfo`，不再是 `any`（[#1184](https://github.com/antdv-next/antdv-next/pull/1184)）
* fix(time-picker)：`antdv-next/time-picker/locale/*` 导出 TimePicker 自己的语言片段，不再指向 DatePicker 的完整 locale（[#1173](https://github.com/antdv-next/antdv-next/pull/1173)）。注意：组件的 `locale` 属性仍需要完整的 `PickerLocale`，原来借这个错误入口传值的写法请改从 `date-picker/locale/*` 引入
* fix：Anchor、AutoComplete、DatePicker 系列、TimePicker、TimeRangePicker、FloatButtonGroup、Image、Masonry、Menu、Pagination、Select、Splitter、TreeSelect 的根节点保留父组件的 scoped CSS id（[#1187](https://github.com/antdv-next/antdv-next/pull/1187)）；Typography 的 Text、Paragraph、Title、Link 同样修复，带省略 Tooltip 时仍需使用 `:deep()`（[#1175](https://github.com/antdv-next/antdv-next/pull/1175)）
* fix(checkbox, radio)：Checkbox.Group、Radio.Group 通过 emit 派发 `update:value`，`@update:value.once` 可以生效，同时使用 `v-model:value` 和 `@update:value` 时不再报 `Invalid prop` 警告（[#1194](https://github.com/antdv-next/antdv-next/pull/1194)）
* fix(splitter)：`resizeStart`、`resize`、`resizeEnd`、`collapse`、`update:collapse`、`draggerDoubleClick` 通过 emit 派发，修复 `.once` 修饰符失效，以及同时使用 `v-model:collapse` 和 `@update:collapse` 时的警告（[#1199](https://github.com/antdv-next/antdv-next/pull/1199)）
* fix(upload)：`preview`、`download` 通过 emit 派发；首次渲染后才绑定 `preview` 监听时，文件名也会变成可点击的预览入口（[#1206](https://github.com/antdv-next/antdv-next/pull/1206)）
* fix(checkbox)：`keydown`、`keypress` 监听可以正常触发（[#1217](https://github.com/antdv-next/antdv-next/pull/1217)）；Checkbox.Group 中数字和字符串 option 值文本相同时（如 `1` 和 `'1'`），选项不再残留（#60018）
* fix(select)：只设置 `defaultValue` 时保持非受控，选择和清空可以正常更新（[#1193](https://github.com/antdv-next/antdv-next/pull/1193)）
* fix(cascader)：`showSearch.searchIcon` 和 ConfigProvider `cascader.searchIcon` 生效（[#1216](https://github.com/antdv-next/antdv-next/pull/1216)）
* fix(input)：Input.Group 恢复渲染，并与 Ant Design 对齐：新增 `compact` 属性，`size` 只作用于组合本身，不再改变组内控件尺寸（[#1176](https://github.com/antdv-next/antdv-next/pull/1176)）
* fix(tree)：DirectoryTree 首次挂载时使用受控的 `expandedKeys` 和 `autoExpandParent`，不再被 `defaultExpandAll` 覆盖（[#1167](https://github.com/antdv-next/antdv-next/pull/1167)）
* fix(form)：Form.Item 的子控件自带 `id` 时，label 的 `for` 指向该 `id`；`htmlFor` 为 `null` 时不关联（#59991）。数据录入组件显式设置 `status=""` 时可以覆盖 Form.Item 的校验状态（#60001）
* fix(transfer)：放在 `Checkbox.Group` 内时，列表项和全选勾选框不再被外层 Group 接管（#59971）
* fix(badge)：某一位数字没有变化的更新之后再次变化时，数字滚动方向正确（#59931）
* fix(card)：ref 通过 `nativeElement` 暴露根元素，并导出 `CardRef` 类型（[#1188](https://github.com/antdv-next/antdv-next/pull/1188)）
* fix(float-button)：BackTop 进度环在悬停时不再变细（#60058）；滚动 iframe 等自定义目标 window 时保留它的横向滚动位置，Anchor 同样受益（#59482）
* fix(tour)：开启 hash 或静态提取 CSS 时，左右方位的选择器正确生成（#60026）
* fix(listy)：`data-*` 等原生属性传到根元素（#60057）；内联 `style` 的优先级高于 `styles.root`（[#1220](https://github.com/antdv-next/antdv-next/pull/1220)）
* fix(cssinjs)：废弃的组件 token 设置为 `0`、`''`、`false` 等假值时，正确映射到新 token，不再被忽略（ant-design/cssinjs-util#40，[#1210](https://github.com/antdv-next/antdv-next/pull/1210)），随 `@antdv-next/cssinjs` 1.2.1 发布
* fix(locale)：补充 ko_KR、pt_BR 缺失的清除按钮和 OTP 格子文案（#59978、#60002）；修正 ko_KR 表单校验文案的语序和助词（#59982），以及 pt_BR Transfer、表单校验文案的拼写（#60002）

**📖 文档 Documentation**

* docs(upload)：说明如何从 `UploadFile` 取到原始文件（#60016）
* docs(layout)：补充 Sider `collapsedWidth` 支持字符串值（#60029）
* docs(card)：修正 CardGrid `hoverable` 的默认值为 `true`（[#1202](https://github.com/antdv-next/antdv-next/pull/1202)），`size`、`type` 说明与 Ant Design 对齐（[#1212](https://github.com/antdv-next/antdv-next/pull/1212)）
* docs(calendar)：API 表展开 `CalendarMode`、`SelectInfo`、`HeaderRender` 等类型别名，写出 `info` 的完整结构（[#1184](https://github.com/antdv-next/antdv-next/pull/1184)）

**🛠 重构与维护 Refactor & Maintenance**

* perf(theme)：暗色算法直接复用预设色的暗色色板，不再重复生成（#59979）
* chore(sync)：ant-design 上游跟踪推进到 `5430a0979`，cssinjs-util 推进到 `8943410`

**🧰 基础设施与依赖 Infrastructure & Dependencies**

* chore(deps)：升级 `@v-c/*`。其中 `@v-c/select` 1.3.5 的搜索框 `autocomplete` 默认改为 `off`，无激活项时按 ↑ 从最后一项开始，值为 `0` 的选项 label 等正常渲染；`@v-c/tree` 1.2.7 让 `<TreeNode>` 子组件写法的 `defaultExpandAll` / `defaultExpandedKeys` 在首次挂载时生效；`@v-c/tabs` 1.4.6 首次挂载时指示条不再带动画，`styles.indicator` 中的尺寸优先于计算值；`@v-c/steps` 1.0.7 在步骤内可聚焦元素上按 Enter / Space 不再切换步骤；`@v-c/pagination` 1.3.3 新增 `tg_TJ` 语言；`@v-c/input-number` 1.2.2 在 `readOnly` / `disabled` 时不再触发 `step`；`@v-c/util` 1.4.4、`@v-c/trigger` 1.1.8 在依赖重复安装时仍共享上下文，修复 Drawer 抢走弹层中输入框焦点、嵌套弹层点击被当作外部点击的问题；`@v-c/util` 1.4.3、`@v-c/resize-observer` 1.1.5、`@v-c/image` 1.1.6 配合上面的 scoped id 修复；`@v-c/input` 1.3.3、`@v-c/textarea` 1.2.2 支持 `lazy` 修饰符；`@v-c/cascader` 1.1.8 修正 `PanelProps` 的类型约束；`@v-c/listy` 1.2.2 把原生属性传到根元素
* chore(deps)：依赖 `@antdv-next/cssinjs` 1.2.1

## V1.8.3

发布日期：2026-11-24

本次是补丁版本，以问题修复为主。Form 的 `FormInstance` 改为泛型，可以从 model 推导字段和返回值类型；`getFieldsValue` 支持按字段 meta 过滤，`setFieldsValue` 更新嵌套对象时改为深合并。`Select.Option` 子组件写法和 AutoComplete 的 `dataSource` 恢复渲染下拉项。Upload、Transfer、DirectoryTree 在受控模式下不再和外部状态不一致。根入口补齐一批从 antd 迁移时常用的类型导出。同时包含一批从 Ant Design 同步的修复，并升级全部 `@v-c/*` 基础组件。

**✨ 新功能 Features**

* feat(form)：`getFieldsValue` 支持 `getFieldsValue(nameList, filterFunc)` 和 `getFieldsValue({ filter })`，按字段 meta 过滤（[#1128](https://github.com/antdv-next/antdv-next/pull/1128)）。注意：按 `nameList` 查询父路径时，只返回其下已注册的字段，与 Ant Design 一致；`getFieldsValue(true)` 仍返回包含未注册字段的完整数据
* feat(slider)：新增 `startPoint` 属性，设置单滑块模式下高亮轨道的起点（#59877）

**🐞 问题修复 Fixes**

* fix(form)：`setFieldsValue` 更新嵌套对象时深合并，不再丢失未传入的同级字段（[#1106](https://github.com/antdv-next/antdv-next/pull/1106)）；`FormInstance` 改为泛型，`useForm`、`model`、`name`、`getFieldsValue()`、`validateFields()` 可以推导出 model 类型，未指定泛型时保持原有类型（[#1126](https://github.com/antdv-next/antdv-next/pull/1126)）
* fix(select, auto-complete)：`Select.Option` 子组件写法和 AutoComplete 的 `dataSource` 恢复渲染下拉项（[#1105](https://github.com/antdv-next/antdv-next/pull/1105)）
* fix(upload)：受控 `fileList` 下，`customRequest` 同步或在微任务中调用 `onProgress` / `onSuccess` / `onError` 不再被丢弃，文件不会一直停在上传中（[#1155](https://github.com/antdv-next/antdv-next/pull/1155)）；`linkProps` 不是合法的 JSON 字符串时给出开发警告（#59323）
* fix(transfer)：受控 `selectedKeys` 在 `dataSource` 临时清空或过滤后恢复时，保留原有选中项（[#1137](https://github.com/antdv-next/antdv-next/pull/1137)）
* fix(tree)：DirectoryTree 受控 `selectedKeys` 时，父级不更新则选中项保持不变（[#1146](https://github.com/antdv-next/antdv-next/pull/1146)）
* fix(config-provider)：替换 `getPopupContainer`、`getTargetContainer` 回调后，已挂载的弹层组件和 Anchor 使用新回调（[#1123](https://github.com/antdv-next/antdv-next/pull/1123)）；message、notification 和 `Modal.confirm` 静态方法中，`holderRender` 返回的 ConfigProvider 优先于全局配置（[#1111](https://github.com/antdv-next/antdv-next/pull/1111)）
* fix(modal)：`Modal.useModal()` 中 `confirm()` 之后立即调用 `update()` / `destroy()` 能够生效（[#1124](https://github.com/antdv-next/antdv-next/pull/1124)）
* fix(modal, drawer)：`closable.closeIcon` 为 `null` 时不再渲染报错，Modal 保留无图标的关闭按钮，Drawer 不显示关闭按钮（[#1107](https://github.com/antdv-next/antdv-next/pull/1107)）
* fix(message)：容器挂载前就被关闭的静态 message，返回的 Promise 也会 resolve（#59942）
* fix(table)：固定表头且可横向滚动时，表头与表体列对齐（#59963）；自定义 `filterSearch` 收到用户原始输入，不再被去空格和转小写（#59735）；分组列的 `defaultSortOrder` 生效（#59611）
* fix(menu)：`expandIcon` 传入渲染函数时正确渲染，不再把函数源码显示为文本（[#1110](https://github.com/antdv-next/antdv-next/pull/1110)）
* fix(layout)：Header、Content、Footer 支持 `rootClass`（#59697）；使用自定义 `prefixCls` 时保留 `-header` 等带后缀的类名（#59935）
* fix(typography)：浏览器缩放时，未省略的文本不再弹出省略 Tooltip（#59661）；`editable.triggerType` 同时包含 `icon` 和 `text` 时，点击编辑图标只触发一次 `onStart`（#59629）
* fix(button)：布局变化（如出现 loading 图标、切换尺寸）不再带过渡动画（#59886）
* fix(tabs)：卡片式 Tabs 拖拽排序时不再滞后（#59854）
* fix(input-number)：`mode="spinner"` 时 `prefix` 和 `suffix` 与两侧按钮之间保留间距（#59572）
* fix(segmented)：选项图标在任意字号下都与文字垂直居中（[#1115](https://github.com/antdv-next/antdv-next/pull/1115)）
* fix(checkbox)：点击后保留 `indeterminate` 半选状态，原生 input 与样式保持一致（#59859）
* fix(color-picker)：删除渐变色标时至少保留两个，不再产生非法渐变（#59837）
* fix(calendar)：`validRange` 边界带时刻时，边界当天可以选择（#59947）
* fix(mentions)：识别位于行首的提及（#59948）
* fix(steps)：`items[].icon` 为 `0` 时正常显示（#59977）
* fix(watermark)：`font.fontStyle` 为 `none` 时字号、字重等设置不再失效（#59855）
* fix(statistic)：`StatisticTimer` 的 `change` 事件参数类型改为 `number`（#59903）
* fix(badge)：ref 通过 `nativeElement` 暴露根元素，并导出 `BadgeRef` 类型（[#1116](https://github.com/antdv-next/antdv-next/pull/1116)）。注意：原来的 `badgeRef` 不再暴露，请改用 `ref.nativeElement`
* fix(types)：根入口导出 `Breakpoint`、`SiderProps`、`MenuTheme`、`MessageArgsProps`、`ModalFuncProps`、`ModalLocale`、`NotificationArgsProps`、`MappingAlgorithm`、`WatermarkContent`、`WatermarkFont`、`WatermarkText`（[#1164](https://github.com/antdv-next/antdv-next/pull/1164)）以及 `BorderBeamItem`（[#1117](https://github.com/antdv-next/antdv-next/pull/1117)）

**📖 文档 Documentation**

* docs(blog)：新增博客，介绍移动端组件库 `@antdv-next/mobile`（[#1104](https://github.com/antdv-next/antdv-next/pull/1104)）
* docs(table)：新增点击行选中的示例（[#1109](https://github.com/antdv-next/antdv-next/pull/1109)）
* docs(button)：补充 `icon` 属性，说明 `variant="solid"` 时 `color` 默认为 `primary`（[#1129](https://github.com/antdv-next/antdv-next/pull/1129)）
* docs(avatar)：补充 `default` 插槽，AvatarGroup API 与 Ant Design 对齐（[#1108](https://github.com/antdv-next/antdv-next/pull/1108)）
* docs(tree)：说明 `height` 与虚拟滚动的关系（#59937）
* docs：修正中文文档中带 `-cn` 后缀和尾部斜杠、跳转后 404 的站内链接（[#1125](https://github.com/antdv-next/antdv-next/pull/1125)）

**🛠 重构与维护 Refactor & Maintenance**

* perf(tree)：DirectoryTree 范围选择时不再重复遍历节点（#59944）
* perf(descriptions)：计算行之前跳过多余的过滤（#59893）
* refactor：移除 Table 分页回调中未使用的信息（#59900）、MenuItem 中多余的 span 判断（#59820）、Skeleton 中未使用的圆形图片样式（#59672）、Slider 中多余的 Tooltip raf 取消（#59914）、Affix 中多余的测量状态（#59796）
* chore(sync)：ant-design 上游跟踪推进到 `844a147e7`

**🧰 基础设施与依赖 Infrastructure & Dependencies**

* chore(deps)：升级全部 `@v-c/*`，修正 `node16` / `nodenext` 模块解析下的类型导入。其中 `@v-c/picker` 1.7.3 支持解析带时区偏移的 dayjs 值；`@v-c/color-picker` 1.1.0 改进键盘操作和读屏支持；`@v-c/tabs` 1.4.5 修复相同 key 替换 `items` 后面板内容不刷新；`@v-c/input` 1.3.2、`@v-c/menu` 1.4.9、`@v-c/tour` 1.1.7 可以渲染 `0` 等零值；`@v-c/image` 1.1.5、`@v-c/slider` 1.1.7、`@v-c/virtual-list` 1.1.8 的触摸拖动不再带动页面滚动；`@v-c/tree` 1.2.6 恢复受控 key 的守卫，配合 DirectoryTree 的修复，受控 `selectedKeys` 不再被组件自行改写
* ci：新增 `vue-tsc` 类型检查（[#1127](https://github.com/antdv-next/antdv-next/pull/1127)）

## V1.8.2

发布日期：2026-11-16

本次是补丁版本，以问题修复为主。ConfigProvider 新增 `affix` 配置；此前已声明但没有生效的几项组件配置（`qrcode`、`borderBeam`、Watermark 的 `class` / `style`、Upload 的 `accept`）现在可以正常生效。Anchor 和 Table 在滚动时会遵循系统的“减少动态效果”偏好。同时包含一批从 Ant Design 同步的修复，以及 `@antdv-next/cssinjs` 1.2.0。

**✨ 新功能 Features**

* feat(config-provider)：新增 `affix` 配置，可为 Affix 统一设置 `class` 和 `style`（[#1098](https://github.com/antdv-next/antdv-next/pull/1098)）

**🐞 问题修复 Fixes**

* fix(config-provider)：`qrcode`、`borderBeam` 配置生效（[#1102](https://github.com/antdv-next/antdv-next/pull/1102)）
* fix(watermark)：读取 ConfigProvider `watermark` 配置中的 `class` 和 `style`（[#1090](https://github.com/antdv-next/antdv-next/pull/1090)）；`remove` 改为通过 emit 声明，不再是 `onRemove` 属性，动态绑定的监听也会被调用（[#1092](https://github.com/antdv-next/antdv-next/pull/1092)）
* fix(upload)：读取 ConfigProvider `upload` 配置中的 `accept`（[#1086](https://github.com/antdv-next/antdv-next/pull/1086)）；自定义操作图标的 `onClick` 不再触发两次（[#1089](https://github.com/antdv-next/antdv-next/pull/1089)）
* fix(anchor)：用户开启“减少动态效果”时，跳转到目标位置不再播放滚动动画（[#1101](https://github.com/antdv-next/antdv-next/pull/1101)）
* fix(table)：翻页、排序、筛选后滚回首行时，在用户开启“减少动态效果”的情况下不再播放动画（#59864）；`columns` 变化时刷新生效中的排序状态（#59763）
* fix(card)：`actions` 中带 `href` 的 Button 保留图标间距和按钮外观，不再被当作普通链接处理（#59726）
* fix(date-picker, time-picker)：时间面板的单元格居中显示，不再被滚动条裁剪（[#1087](https://github.com/antdv-next/antdv-next/pull/1087)）；可通过 `styles.popup.item` 覆盖其文字对齐方式（#59828）
* fix(alert)：`closable` 为 `null` 时隐藏关闭按钮（[#1099](https://github.com/antdv-next/antdv-next/pull/1099)）；`filled` 变体不显示边框（[#1100](https://github.com/antdv-next/antdv-next/pull/1100)）
* fix(affix)：解析出的 `target` 变化时重新绑定滚动监听（[#1097](https://github.com/antdv-next/antdv-next/pull/1097)）
* fix(z-index)：移除自定义 `zIndex` 后重新计算层级（[#1096](https://github.com/antdv-next/antdv-next/pull/1096)）
* fix(modal)：通过静态方法创建的 `Modal.confirm` 销毁时停止主题监听，主题变化时刷新已打开的 confirm（[#1093](https://github.com/antdv-next/antdv-next/pull/1093)）
* fix(notification)：修改全局配置后，已挂载的 holder 会应用新配置（[#1095](https://github.com/antdv-next/antdv-next/pull/1095)）
* fix(image)：合并预览插槽时不再修改计算属性中的配置（[#1091](https://github.com/antdv-next/antdv-next/pull/1091)）
* fix(typography)：`id` 透传到根元素（[#1082](https://github.com/antdv-next/antdv-next/pull/1082)）；取消编辑后失焦不再保存内容
* fix(empty)：根元素上不再重复出现用户传入的 `class`（[#1103](https://github.com/antdv-next/antdv-next/pull/1103)）
* fix(tag)：`role` 属性透传到 CheckableTagGroup 根元素（[#1088](https://github.com/antdv-next/antdv-next/pull/1088)）
* fix(breadcrumb)：修正 RTL 类名（[#1083](https://github.com/antdv-next/antdv-next/pull/1083)）
* fix(locale)：补全并润色印尼语（id_ID）翻译（#59807）；修正乌兹别克语（uz_UZ）翻译（#59876）

**📖 文档 Documentation**

* docs(listy)：说明 `classes` 和 `styles` 支持传入函数（#59814）
* docs(tag)：修正 `closeIcon` 插槽的说明（[#1088](https://github.com/antdv-next/antdv-next/pull/1088)）
* docs(site)：页头和页脚新增移动端文档入口
* docs(card)：按钮对齐调试示例新增 `actions` 中带 `href` 的 Button 用例（#59726）

**🛠 重构与维护 Refactor & Maintenance**

* refactor(form)：移除表单项校验状态计算中不会执行到的防抖分支（#59832）
* refactor(watermark)：移除未使用的动画帧引用（#59797）
* test(input)：补充 Input.OTP 在输入法组合输入（IME）下的测试用例（#58762）
* chore(sync)：ant-design 上游跟踪推进到 `608df2cf27`，cssinjs 上游跟踪推进到 `2f3ff72`

**🧰 基础设施与依赖 Infrastructure & Dependencies**

* chore(deps)：升级 `@antdv-next/cssinjs` 1.2.0，`useCSSVarRegister` 支持 `preserve`，指定的 key 保留原始值、不转换为 CSS 变量；`@v-c/menu` 1.4.7，禁用子菜单的行为与 `@rc-component/menu` 1.6.2 对齐（#59826）；`@v-c/util` 1.4.1、`@v-c/color-picker` 1.0.9、`@v-c/checkbox` 1.0.3
* ci：`@antdv-next/cssinjs` 配置了 npm trusted publishing，1.2.0 是首个由 Release 工作流自动发布的版本，发布的包带有 provenance 签名
* ci(deploy)：修复发版时文档站部署被取消的问题。推送版本 tag 触发的测试完成后，不再取消 main 分支正在进行的部署；同时只有推送到 main 才会触发部署

## V1.8.1

发布日期：2026-11-06

本次是补丁版本。DatePicker / TimePicker 底部的“今天／此刻”和确认按钮改为原生按钮，可以用键盘聚焦，放在表单里点击也不会提交表单；新增 `components.nowButton` 和 `components.okButton`，可分别自定义这两个按钮。同时修复了 Table 在小号、中号尺寸下“展开全部”图标没有和行展开图标对齐的问题，并升级一批 `@v-c/*` 基础组件，改进 Menu、Collapse、Table 的键盘操作和无障碍表现。从这个版本起，antdv-next 由 GitHub Actions 通过 npm trusted publishing 自动发布，发布的包带有 provenance 签名。

**✨ 新功能 Features**

* feat(date-picker, time-picker)：底部的“今天／此刻”按钮和确认按钮改为 `type="button"` 的原生按钮，可以通过键盘聚焦，在表单中点击不会触发提交；当天不可选时，“今天”按钮使用 `disabled` 禁用。新增 `components.nowButton`、`components.okButton`；`components.button` 废弃，仅作为 `okButton` 的回退，同时配置时 `okButton` 优先（#59778）。注意底部的 DOM 结构有变化：`ul.ant-picker-ranges > li` 改为 `div.ant-picker-ranges`，按钮直接放在其中；`.ant-picker-now-btn` 不再存在，`.ant-picker-now`、`.ant-picker-ok` 直接加在按钮上。自定义了这部分样式的项目需要调整选择器

**🐞 问题修复 Fixes**

* fix(table)：小号和中号尺寸下，表头的“展开全部”图标与行展开图标对齐（#59795）

**📖 文档 Documentation**

* docs(date-picker, time-picker)：新增 Components 说明，介绍 `nowButton`、`okButton` 以及自定义按钮需要透传的属性
* fix(site)：组件总览页的搜索框吸顶时，边框不再闪烁（[#1081](https://github.com/antdv-next/antdv-next/pull/1081)）

**🧰 基础设施与依赖 Infrastructure & Dependencies**

* chore(deps)：升级 `@v-c/picker` 1.7.0（即上面的底部按钮改动）；`@v-c/menu` 1.4.6，非内联模式下在菜单根节点按 Esc 会关闭所有展开的子菜单，子菜单内按 Esc 不再冒泡到外层；`@v-c/collapse` 1.0.3，面板标题支持用空格键展开 / 收起，展开时通过 `aria-controls` 关联内容区域，标题内部交互元素的键盘事件不再触发折叠；`@v-c/table` 1.3.7，用于测量列宽的隐藏行设为不可见并加上 `inert`，其中的控件不再进入 Tab 顺序；`@v-c/virtual-list` 1.1.5，触摸被中断（`touchcancel`）后正确重置触摸状态
* ci：新增 Release 工作流，推送版本 tag 后由 GitHub Actions 通过 npm trusted publishing 自动发布 antdv-next 和 @antdv-next/cssinjs

## V1.8.0

发布日期：2026-11-05

本次版本将 ant-design 上游跟踪推进到 6.7.0（`550d75dbb3`），带来一批 ConfigProvider 全局配置能力：Timeline、Steps、Divider、Alert、Tag、Button 支持在顶层统一配置 `variant`，AutoComplete、Cascader、TreeSelect 支持全局 `allowClear`，Select 支持全局 `autoComplete`。Select 类组件与 DatePicker / TimePicker 新增 `suffix` 属性与插槽，`allowClear` 配置在选择类和日期类组件间统一；Form 的 `labelAlign` 支持逻辑方向 `start` / `end`，并实现了 `preserve` 与 `clearOnDestroy`。此外 Space 支持 `align="stretch"`，Listy 支持 `scrollWidth`，Pagination 的 `change` 事件提供 `recommendPage`，ColorPicker 新增 `popup.container` 语义化节点；同时修复了 Tour、Tooltip、Tag、Timeline、Tabs、TreeSelect 等组件的一批问题，并让 antdv-next 与文档站的 vue-tsc 类型检查通过。

**✨ 新功能 Features**

* feat(config-provider)：Timeline、Steps、Divider、Alert、Tag、Button 支持通过 ConfigProvider 配置 `variant`；`useVariant` 支持按组件自定义可选值与默认值（#59576、#59577、#59578、#59587、#59588、#59589、#59581）
* feat(select, cascader, tree-select, auto-complete)：新增 `suffix` 属性与 `#suffix` 插槽，插槽可接收展开 / 搜索状态；`suffixIcon` 废弃但仍可用，并读取 ConfigProvider 的 `suffix` / `suffixIcon`（#59185）
* feat(date-picker, time-picker)：DatePicker、RangePicker、TimePicker 新增 `suffix` 属性与插槽，`suffixIcon` 废弃；RangePicker 现在读取 ConfigProvider 中的 `suffix` / `suffixIcon`；`suffix` 为 `false` / `null` 时不再渲染空的后缀容器（#59240）
* feat(select, cascader, tree-select, date-picker, time-picker)：`allowClear` 统一为与 ConfigProvider 按字段合并，支持 `disabled`、`label`、`tabIndex`（#59566、#59567）
* feat(auto-complete, cascader, tree-select)：支持通过 ConfigProvider 配置 `allowClear`，ConfigProvider 新增 `autoComplete` 组件配置（#59591、#59592、#59593）
* feat(select)：支持通过 ConfigProvider 配置 `autoComplete`（#59632）
* feat(form)：`labelAlign` 支持 `start` / `end`，`left` / `right` 废弃并给出警告（#59760）；实现 `preserve` 与 `clearOnDestroy`，`preserve={false}` 时字段移除会同步删除 `model` 中的值（[#1078](https://github.com/antdv-next/antdv-next/pull/1078)）
* feat(color-picker)：`classes` / `styles` 新增 `popup.container`；废弃的 `styles.popupOverlayInner` 改为从合并后的样式读取，ConfigProvider 与函数形式同样生效（#59743）
* feat(pagination)：pageSize 变化时 `change` 事件的第三个参数提供 `{ recommendPage }`，Table 分页同样透传；导出 `PaginationOnChangeInfo` 类型（#58604）
* feat(space)：`align` 支持 `stretch`（#59005）
* feat(listy)：支持 `scrollWidth` 横向滚动（#59197）；`rowKey` 函数可接收 `index`（#59347）
* feat(tree)：非 checkable 模式下 `selectable={false}` 的节点与禁用节点样式一致（#58906）；Tree 与 DirectoryTree 支持数据节点类型泛型（`TreeConstructor` / `DirectoryTreeConstructor`）
* feat(input)：Input.OTP 的每个输入格提供本地化的无障碍名称（`locale.Input.otpCell`），`aria-invalid` 设置在输入格而非容器上（#59722）
* feat(time-picker)：点击清除图标时触发 `clear` 事件（#58403，[#1063](https://github.com/antdv-next/antdv-next/pull/1063)）
* feat(locale)：fr_FR、de_DE、it_IT 新增清除按钮文案（#59723）；hy_AM、sq_AL 改用 `@v-c/pagination` 自带的分页语言包（#59500）

**🐞 问题修复 Fixes**

* fix(select)：默认的箭头、加载、搜索图标添加 `aria-hidden`（#59709）；`showArrow` 此前被内部覆盖而不生效，现在按 `showArrow ?? suffix !== null` 计算；Cascader 的 ConfigProvider `suffixIcon` 只替换默认下拉箭头，不再替换加载与搜索图标，与上游一致
* fix(select, tree-select)：将 `on*` 监听声明为 emits，修复 `mouseenter` / `mouseleave` 未透传到原生事件、`search` 事件未声明的问题（[#1080](https://github.com/antdv-next/antdv-next/pull/1080)）；TreeSelect 声明 `clear` 事件（[#1079](https://github.com/antdv-next/antdv-next/pull/1079)）；TreeSelect 弹层 `zIndex` 从 `styles.popup.root` 读取，而不是 `styles.root`（[#1074](https://github.com/antdv-next/antdv-next/pull/1074)）
* fix(button)：设置 `href` 时保留 `tabIndex`，禁用时为 `-1`（#59732）
* fix(statistic)：极大或极小的数值先展开科学计数法再格式化（#59693）
* fix(pagination)：恢复自定义链接的禁用样式（#59780）
* fix(splitter)：触摸拖拽被取消（`touchcancel`）时正确结束拖拽（#59712）
* fix(form)：编辑后的 `noStyle` 子项保留父级的校验状态（#59708）
* fix(theme)：`getDesignToken` 支持空的 `algorithm` 数组（#59695）
* fix(input)：密码框的显示 / 隐藏切换按钮提供无障碍名称（[#1077](https://github.com/antdv-next/antdv-next/pull/1077)）；Input.OTP 的输入格随 `status`、`disabled`、`aria-*` 的变化更新
* fix(tour)：点击完成时 `update:open` 只触发一次（[#1070](https://github.com/antdv-next/antdv-next/pull/1070)）；标题、`description`、`cover` 为空字符串或 `false` 时不再渲染对应区域（[#1069](https://github.com/antdv-next/antdv-next/pull/1069)）
* fix(tooltip, tag)：默认插槽渲染全部子节点，而不是只渲染第一个（[#1065](https://github.com/antdv-next/antdv-next/pull/1065)、[#1059](https://github.com/antdv-next/antdv-next/pull/1059)）
* fix(popover, tooltip)：修复 Windows 下打开动画结束后文字抖动的问题（[#1062](https://github.com/antdv-next/antdv-next/pull/1062)）
* fix(timeline)：`mode`、`reverse`、`pending`、`pendingDot` 不再泄漏为根元素的 DOM 属性（[#1064](https://github.com/antdv-next/antdv-next/pull/1064)）
* fix(tabs)：从 ConfigProvider 读取 `indicator`、`indicatorSize`、`icons`、`more` 配置（[#1058](https://github.com/antdv-next/antdv-next/pull/1058)）
* fix(drawer)：标题来自插槽时保留 `aria-labelledby`（[#1071](https://github.com/antdv-next/antdv-next/pull/1071)）
* fix(tree)：函数形式的 `showLeafIcon` 返回结果添加 `switcher-line-custom-icon` class（[#1073](https://github.com/antdv-next/antdv-next/pull/1073)）
* fix(menu)：折叠且菜单项没有图标时渲染首字母作为兜底图标（[#1076](https://github.com/antdv-next/antdv-next/pull/1076)）
* fix(checkbox)：原生 input 获得焦点时触发 `focus` 事件（[#1060](https://github.com/antdv-next/antdv-next/pull/1060)）
* fix(message)：修复 Safari 下消息堆叠闪烁（[#1061](https://github.com/antdv-next/antdv-next/pull/1061)）
* fix(locale)：ne_NP 使用对应的分页语言包，不再回退到 en_US（#59499）；完善 cs_CZ 翻译（#59787）
* fix(types)：antdv-next 源码与文档站的 vue-tsc 类型检查通过，补齐 TimePicker（Dayjs 值类型）、Calendar（泛型插槽）、Listy（`ListyRef` 的 Key 类型）、Cascader（`clear` 语义节点）等类型缺口，并修复了类型检查暴露出的几个运行时有问题的 demo

**⚡ 性能 Performance**

* perf(table)：树形数据筛选时不再重复过滤子孙节点（#59719）

**📖 文档 Documentation**

* docs(tag)：补充 `closable` 配置说明，基础示例改为可关闭（#59720）
* docs(dropdown)：移除 `openChange` 事件中过时的说明（#59747）
* docs(input-number)：语义化示例补充 `clear` 节点（#59251）
* docs(auto-complete)：修复分类搜索示例的弹层样式（#59767）
* docs(tour)：API 表格补充 `keyboard` 属性（[#1068](https://github.com/antdv-next/antdv-next/pull/1068)）
* docs：移除事件表格中残留的 `update:value` 行（[#1067](https://github.com/antdv-next/antdv-next/pull/1067)）

**🛠 重构与维护 Refactor & Maintenance**

* refactor(form)：移除过时的 IE 样式兼容（`fallbackCmp`），每个表单项少渲染一个注释节点（#59510）
* refactor(style)：移除 Space（#59766）、QRCode（#59716）中未使用的样式，以及 Watermark 中未使用的常量（#59407）
* chore(sync)：ant-design 上游跟踪推进到 6.7.0（`550d75dbb3`）

## V1.7.1

发布日期：2026-10-27

本次版本将 ant-design 上游跟踪推进到 6.6.8 之后的 master（`912d4066db`），以问题修复为主。Splitter 支持在顶层统一配置 `destroyOnHidden`；集中修复了组件卸载后实例仍被引用、无法回收的问题（模块级共享的 vnode、卸载时的 watcher 清理、FormItem 持有的 DOM），以及 FormItem 改名后字段注册错乱、Steps 未绑定 `change` 时仍渲染可点击语义、Statistic 的 `#formatter` 插槽不生效等问题。同时升级了一批 `@v-c/*` 基础组件：输入类组件的 `allowClear` 配置统一，Pagination 的交互语义移到内部控件上。

**✨ 新功能 Features**

* feat(splitter)：Splitter 支持顶层 `destroyOnHidden`，作用于所有面板，可在单个面板上覆盖（[#1046](https://github.com/antdv-next/antdv-next/pull/1046)）

**🐞 问题修复 Fixes**

* fix(empty, popconfirm, float-button, cascader, qrcode)：模块级共享的内置图片 / 图标 vnode 以及从 props、插槽、ConfigProvider 传入的 vnode 会一直持有首次挂载的组件实例，导致卸载后无法回收；现在在渲染阶段克隆（[#1056](https://github.com/antdv-next/antdv-next/pull/1056)）
* fix(anchor, checkbox, form, grid, affix)：卸载时的 watcher 清理不再读取响应式状态，子组件卸载不会让父组件多渲染一次，父组件也不再持有已卸载组件的 computed。涉及 Anchor、CheckboxGroup、Form、Affix，以及使用 `useBreakpoint` 的 Row、Table、Avatar、Pagination、Descriptions、Steps、Masonry、FormItem
* fix(form)：FormItem 卸载后释放已脱离文档的 DOM（[#1040](https://github.com/antdv-next/antdv-next/pull/1040)）；FormItem 的 `name` 变化时重新注册字段，动态列表中新增的项不再覆盖改名的项，`validateFields` / `resetFields` 不再漏掉字段；字符串 label 末尾的 `|` 不再被去掉（#59599）
* fix(steps)：未绑定 `change` 或 `v-model:current` 时不再渲染 `role="button"`、`tabindex` 等可点击语义，只绑定 `v-model:current` 时恢复波纹效果（[#1057](https://github.com/antdv-next/antdv-next/pull/1057)）；props 不再泄漏为根元素的 DOM 属性（[#1054](https://github.com/antdv-next/antdv-next/pull/1054)）；错误状态的步骤图标渲染为 `CloseOutlined`（[#1049](https://github.com/antdv-next/antdv-next/pull/1049)）
* fix(statistic)：实现文档中的 `#formatter` 插槽，作用域参数为 `{ value }`，优先于 `formatter` 属性，Statistic.Timer 同样生效（[#1047](https://github.com/antdv-next/antdv-next/pull/1047)）
* fix(modal)：恢复确认框内容的排版样式（[#1051](https://github.com/antdv-next/antdv-next/pull/1051)）；内部面板（PurePanel）的 `#footer` 插槽没有传入 `originNode` / `extra` 参数，解构时报错
* fix(table)：动态注册的 `expandedRowRender` 插槽不渲染展开列（[#1048](https://github.com/antdv-next/antdv-next/pull/1048)）
* fix(switch)：通过 ref 暴露 `nativeElement`、`focus`、`blur`（[#1055](https://github.com/antdv-next/antdv-next/pull/1055)）
* fix(slider)：范围模式下 `blur` 事件只触发一次（[#1037](https://github.com/antdv-next/antdv-next/pull/1037)）；支持 `mark` 插槽渲染（[#1041](https://github.com/antdv-next/antdv-next/pull/1041)）
* fix(spin)：语义化 classes / styles 作用到自定义指示器（[#1043](https://github.com/antdv-next/antdv-next/pull/1043)）
* fix(space)：分隔符的 class 由 `prefixCls` 派生，与上游一致（[#1042](https://github.com/antdv-next/antdv-next/pull/1042)）
* fix(listy)：虚拟滚动条背景色使用 `colorSplit`（[#1053](https://github.com/antdv-next/antdv-next/pull/1053)）
* fix(message)：消息列表的内容区不再拦截指针事件（[#1045](https://github.com/antdv-next/antdv-next/pull/1045)）
* fix(upload)：判断缩略图时忽略 URL 中的查询参数与 hash（#59649）；图片解码失败时预览 Promise 正常结束并清理资源（#59583）
* fix(pagination)：分页禁止文本选中（#59638）；内部控件保留焦点样式（#59573）
* fix(progress)：`aria-valuenow` 使用 `percent`，而不是成功进度（#59634）；线形进度条支持字符串形式的 `width`（#59597）
* fix(card)：重置标题中 Typography 标题的外边距（#59613）
* fix(color-picker)：恢复格式选择器的字号与间距（#59610）

**📖 文档 Documentation**

* docs(config-provider)：wave 示例改用 happy-work-theme 的 `HappyProvider`（[#1052](https://github.com/antdv-next/antdv-next/pull/1052)）
* docs(spin)：语义化示例补充 `section` / `description` / `container`（[#1044](https://github.com/antdv-next/antdv-next/pull/1044)）
* docs：修正 FAQ 错别字（#59656）；CDN 示例版本更新到 1.7.0；站点的七夕彩蛋替换为 1024 程序员节彩蛋（`/1024`）

**🧰 工程与依赖 Infrastructure & Dependencies**

* chore(deps)：升级 `@v-c/util` 1.4.0、`input` 1.3.0、`textarea` 1.2.0、`input-number` 1.2.0、`select` 1.3.0、`picker` 1.6.0、`mentions` 1.3.0，统一 `allowClear` 配置（`allowClear.disabled` 为 `true` 时不再渲染清除按钮）；`@v-c/pagination` 1.3.0，页码与上一页 / 下一页的交互语义从 `li` 移到内部控件上
* chore(deps)：升级 `@v-c/menu` 1.4.4、`tabs` 1.4.3、`tour` 1.1.3、`slick` 1.0.3、`color-picker` 1.0.8（卸载清理修复：Menu、ColorPicker 卸载不再触发父组件重渲染，Tour 不再遗留 window 监听），以及 `virtual-list` 1.1.4、`progress` 1.1.0、`upload` 1.1.1、`switch` 1.0.2、`image` 1.1.3、`table` 1.3.5
* refactor(style)：移除 Tabs（#59662）、Tooltip（#59644）、Notification（#59645）、Dropdown（#59605）、Input（#59604）中已失效的选择器与样式；Anchor 移除未使用的组件 token `anchorBallSize`（#59389）
* chore(sync)：ant-design 上游跟踪推进到 6.6.8 之后的 master（`912d4066db`）

## V1.7.0

发布日期：2026-10-17

本次版本把 ant-design 上游跟踪推进到 `6931029095`（6.6.5 之后，含部分 6.7 修复），并带来一批新能力：Table 支持一键展开当前页全部行，Typography 新增 `shimmer` 闪烁效果，BorderBeam 支持通过 `items` 逐条配置流光，Listy 支持 `rowHoverable`，Menu 折叠时的悬浮提示可配置，RadioGroup / CheckboxGroup / Dropdown 补齐语义化节点；输入类组件的 `allowClear` 统一为与 ConfigProvider 按字段合并，Select、Cascader、TreeSelect 的清除按钮有了本地化的无障碍名称。同时修复了 DatePicker 无法透传 `autoComplete`、Alert 鼠标事件不触发、Pagination 默认中文文案、Popover 预设色背景、数字 `0` 内容在多个组件中不渲染等问题，并升级了 `@v-c/picker`、`input`、`pagination`、`notification`、`slider`、`qrcode`、`virtual-list`。由于 Alert 组件 token 改名，并移除了 Slider 已废弃的 `afterChange`，本次以 minor 版本发布。

> ⚠️ 本版本包含破坏性改动，详情见 **破坏性变更** 章节。

**✨ 新功能 Features**

* feat(table)：通过 `expandable.showExpandAll` / `onExpandAll` 展开当前页全部行，`components.ExpandIcon` 可自定义行展开与全部展开图标；`expandable.expandIcon` 废弃（[#1031](https://github.com/antdv-next/antdv-next/pull/1031)）
* feat(typography)：支持 `shimmer` 闪烁效果（[#1033](https://github.com/antdv-next/antdv-next/pull/1033)）
* feat(border-beam)：支持通过 `items` 逐条配置流光（[#1033](https://github.com/antdv-next/antdv-next/pull/1033)）
* feat(listy)：支持 `rowHoverable`（[#1033](https://github.com/antdv-next/antdv-next/pull/1033)）
* feat(tabs)：新增 `more.open` / `more.onOpenChange`，`more.visible` / `more.onVisibleChange` 废弃（[#1033](https://github.com/antdv-next/antdv-next/pull/1033)）
* feat(menu)：支持 `tooltip` 配置，可自定义或关闭 inline 折叠时菜单项的悬浮提示（[#1004](https://github.com/antdv-next/antdv-next/pull/1004)）
* feat(radio, checkbox)：RadioGroup 与 CheckboxGroup 支持 `classes` / `styles`（`root`、`item`、`itemIcon`、`itemLabel`）；feat(dropdown)：新增 `menu` 语义化节点（[#1032](https://github.com/antdv-next/antdv-next/pull/1032)）
* feat(input, textarea, mentions)：支持 `allowClear.tabIndex`，`allowClear` 与 ConfigProvider 配置按字段合并；InputNumber 的 `allowClear` 采用相同的合并规则；新增 `locale.global.clear` 文案（[#1029](https://github.com/antdv-next/antdv-next/pull/1029)）
* feat(select, cascader, tree-select)：清除按钮提供本地化的无障碍名称，可通过 `allowClear.label` 自定义（[#1031](https://github.com/antdv-next/antdv-next/pull/1031)）
* feat(upload)：新增 `focus` 事件；feat(splitter)：折叠按钮文案支持本地化（`locale.Splitter`）；feat(table)：行选择使用本地化的无障碍名称，选择菜单触发器可键盘操作（[#1030](https://github.com/antdv-next/antdv-next/pull/1030)）
* feat(pagination)：新增 `hy_AM`、`sq_AL` 语言包（依赖 `@v-c/pagination` 1.2.0）

**💥 破坏性变更 Breaking Changes**

* **alert**：新增组件 token `containerBorderRadius`，替换与全局 token 重名的 `borderRadius`。此前通过 `components.Alert.borderRadius` 直接配置 Alert 圆角的写法需迁移到 `containerBorderRadius`；`borderRadius` 保留局部 Global Token 的语义（[#1019](https://github.com/antdv-next/antdv-next/pull/1019)，#59305）
* **slider**：移除已废弃的 `afterChange` 事件，拖拽结束的回调统一由 `changeComplete` 触发（[#997](https://github.com/antdv-next/antdv-next/pull/997)）

**🐞 问题修复 Fixes**

* fix(date-picker)：DatePicker / RangePicker 无法将 `autoComplete` 透传到内部输入框；现在默认渲染 `autocomplete="off"`，并支持通过 `autoComplete` / `autocomplete` 覆盖（[#1036](https://github.com/antdv-next/antdv-next/pull/1036)，[#1027](https://github.com/antdv-next/antdv-next/issues/1027)）
* fix(alert)：`click`、`mouseenter`、`mouseleave` 事件不触发（[#1020](https://github.com/antdv-next/antdv-next/pull/1020)）
* fix(pagination)：未配置 locale 时默认文案为中文（[#1010](https://github.com/antdv-next/antdv-next/pull/1010)）；布尔值 `showSizeChanger` 无法继承 ConfigProvider 的 `selectProps`，`showQuickJumper.goButton` 渲染函数不生效（[#1008](https://github.com/antdv-next/antdv-next/pull/1008)）；`disabled` 作用到每个分页项，简洁模式的「下一页」可以用 Tab 聚焦（依赖 `@v-c/pagination` 1.2.0）
* fix(popover, popconfirm)：设置预设色时只有箭头变色、面板背景不变（[#1012](https://github.com/antdv-next/antdv-next/pull/1012)）；Popover 的 `title` 为数字 `0` 时弹层结构被破坏（[#1014](https://github.com/antdv-next/antdv-next/pull/1014)）
* fix：数字 `0` 内容不再被当成空值，Result、Input.OTP、Upload（[#1022](https://github.com/antdv-next/antdv-next/pull/1022)）、Drawer 的 `footer`（[#1002](https://github.com/antdv-next/antdv-next/pull/1002)）、OTP 分隔符（#59518）、Upload 的 `showUploadList.extra`（#59438）、Transfer 的 `selectAllLabels`（#59487）均可正常渲染
* fix(popconfirm, cascader)：渲染函数返回 `null` 时函数源码被渲染进 DOM（[#1011](https://github.com/antdv-next/antdv-next/pull/1011)）
* fix(modal)：`Modal.confirm` 传入 `icon: false` 无法隐藏默认图标（[#1006](https://github.com/antdv-next/antdv-next/pull/1006)）；ConfigProvider 的 modal 确认框图标配置不生效（[#1007](https://github.com/antdv-next/antdv-next/pull/1007)）
* fix(notification)：`wrapper`、`section`、`close`、`progress` 语义化 classes 与 styles 不生效（[#1009](https://github.com/antdv-next/antdv-next/pull/1009)）；离场动画期间通知内容保留指针事件（#59435）；悬停只作用于列表内容，卸载时释放悬停状态（依赖 `@v-c/notification` 2.0.6）
* fix(table)：树形数据全选时包含子孙节点（#59342）；选择菜单的作用范围（#59570）；排序后固定表头的悬停背景（#59554）
* fix(input)：Password 的 `v-model:icon-visible` 无效且原生 input 泄漏 `iconvisible` 属性（[#986](https://github.com/antdv-next/antdv-next/pull/986)）；Input.Search 的输入框渲染为 `type="search"`（[#987](https://github.com/antdv-next/antdv-next/pull/987)），并消费 ConfigProvider 的 `inputSearch.searchIcon`（[#989](https://github.com/antdv-next/antdv-next/pull/989)）；Input.OTP 的 `focus` 事件不触发、聚焦时未回到第一个空格（[#993](https://github.com/antdv-next/antdv-next/pull/993)），粘贴带格式的文本时保留数字（#59580）
* fix(tree-select)：读取 ConfigProvider 的 `class` / `style`，root 样式不再漏进弹层（[#1030](https://github.com/antdv-next/antdv-next/pull/1030)）
* fix(select)：从 ConfigProvider 的 `select` 配置继承 `allowClear`，AutoComplete 保持默认 `allowClear: false`（[#1025](https://github.com/antdv-next/antdv-next/pull/1025)）；Form.Item 的校验状态不再影响 `popupRender` 里的内容（#59463）
* fix(mentions)：消费 ConfigProvider 的全局 `allowClear` 配置及其 `disabled` 字段（[#998](https://github.com/antdv-next/antdv-next/pull/998)）
* fix(slider)：垂直 Slider 的 Tooltip 在 LTR 模式下固定显示在左侧（[#1034](https://github.com/antdv-next/antdv-next/pull/1034)）；拖拽结束后焦点保持在被拖动的滑块上（依赖 `@v-c/slider` 1.1.5）
* fix(qrcode)：未监听 `refresh` 事件时仍渲染「刷新」按钮（[#1021](https://github.com/antdv-next/antdv-next/pull/1021)）；aria 属性透传到根 `svg`（依赖 `@v-c/qrcode` 1.0.2）
* fix(result)：三张状态插图同步为上游当前版本，不再停留在 v4 旧版（[#1024](https://github.com/antdv-next/antdv-next/pull/1024)）
* fix(segmented)：props 不再泄漏成根元素的 DOM 属性（[#1026](https://github.com/antdv-next/antdv-next/pull/1026)）
* fix(masonry)：`items.children` 优先于 `itemRender`（[#996](https://github.com/antdv-next/antdv-next/pull/996)）
* fix(listy)：`onScroll` 不再作为 prop 继承，`scroll` 事件通过 emits 正确派发（[#995](https://github.com/antdv-next/antdv-next/pull/995)）
* fix(image)：preview 配置的 `mask.closable` 不生效（[#984](https://github.com/antdv-next/antdv-next/pull/984)）
* fix(tour)：`closeIcon` 以渲染函数传入时无法渲染（[#1003](https://github.com/antdv-next/antdv-next/pull/1003)）
* fix(progress)：`aria-label` 与 `aria-labelledby` 无法输出到 DOM（[#1015](https://github.com/antdv-next/antdv-next/pull/1015)）
* fix(tree, table)：虚拟滚动条背景色因 CSS 变量前缀不匹配（`--rc-` → `--vc-`）而不生效（[#1001](https://github.com/antdv-next/antdv-next/pull/1001)）；触摸平滑滚动在单步小于 1 像素时停止（依赖 `@v-c/virtual-list` 1.1.3）
* fix(avatar)：较大断点下保留响应式尺寸（#59446）
* fix(upload)：保留 `linkProps` 的 `onClick`（#59324）
* fix(descriptions)：嵌套 Descriptions 的样式互相隔离（#59547）
* fix(color-picker)：恢复紧凑模式下 InputNumber 的控件（#59538）
* fix(tooltip)：圆角上限规则作用到面板容器（#59568）
* fix(typography)：编辑按钮不再嵌套按钮语义（#59112）
* fix(form)：`aria-describedby` 指向只有警告的提示信息（#59443）
* fix(locale)：改进罗马尼亚语（`ro_RO`）翻译（#59528）

**📖 文档 Documentation**

* docs：首页适配移动端（[#999](https://github.com/antdv-next/antdv-next/pull/999)），修复首页静谧主题图标不显示（[#992](https://github.com/antdv-next/antdv-next/pull/992)），移除 Skeleton 重复的 SkeletonAvatar 章节并修复失效锚点（[#1028](https://github.com/antdv-next/antdv-next/pull/1028)），文档与 demo 中的 Logo 替换为 antdv-next 图标（[#991](https://github.com/antdv-next/antdv-next/pull/991)）
* docs(mentions)：补充 `validateSearch` 并修正回调签名（#59484）；docs(descriptions)：修正 `column` 说明（#59533）；docs(watermark)：修正 `fontWeight` 类型；修正 Carousel、Cascader 文档的错别字与 demo 文案（#59516，#59523）

**🧰 工程与依赖 Infrastructure & Dependencies**

* chore(deps)：升级 `@v-c/picker` 1.5.3（`autoComplete` / `name` / `required` 透传到输入框）、`@v-c/input` 1.2.0、`@v-c/pagination` 1.2.0、`@v-c/notification` 2.0.6、`@v-c/slider` 1.1.5、`@v-c/qrcode` 1.0.2、`@v-c/virtual-list` 1.1.3
* refactor(style)：移除 Notification、Avatar 的旧版 IE 样式（#59520）、Descriptions 废弃的无标签样式（#59555）与旧的折叠动画样式（#59496），字重改用数值（#59478）
* chore(sync)：ant-design 上游跟踪推进到 `6931029095`（6.6.5 之后，含部分 6.7 修复）

## V1.6.0

发布日期：2026-10-02

本次版本是一轮性能专项：共享设计 token 的派生链、样式 hook 只解析一次 token、各封装层只向 `@v-c/*` 转发实际设置的属性、Table 向 `@v-c/table` 传递引用稳定的列配置，并修复了样式延迟卸载定时器把已卸载组件树留在内存里的问题。生产构建下 1000 个 Button 的热挂载从 157 ms 降到 116 ms、堆内存从 92 MB 降到 48 MB，200 个 DatePicker 从 368 ms 降到 156 ms，1000 行 Table 的冷挂载从 439 ms 降到 225 ms。`@antdv-next/cssinjs` 同步发布 1.1.0 并新增公开 API，`@v-c/util`、`trigger`、`picker`、`select`、`table`、`menu`、`tooltip` 全部升级到配套的正式版，依赖下限整体抬高，因此本次以 minor 版本发布。同时把 ant-design 上游跟踪推进到 `820e1a8c2d`，并集中修复了一批 Form 校验、Alert、Drawer、Descriptions、ColorPicker、ConfigProvider 等组件的问题；IDE 的 web-types 改为从 `global.d.ts` 生成，覆盖全部 128 个全局组件。

**⚡ 性能 Performance**

以下数据均为生产构建、同一台机器（Apple M2 Pro，Chrome 154）、3 页 × 5 次热挂载取均值，对比对象是 1.5.6：

| 场景 | 实例数 | 热挂载 ms | 堆内存 MB |
| --- | ---: | ---: | ---: |
| Button | 1000 | 157 → 116 | 92 → 48 |
| Input | 500 | 91 → 65 | 54 → 27 |
| Select | 500 | 305 → 200 | 80 → 77 |
| DatePicker | 200 | 368 → 156 | 61 → 47 |
| Menu（inline，500 项） | 1 | 206 → 143 | 77 → 47 |
| Form（100 个 Form.Item + Input） | 1 | 84 → 57 | 40 → 21 |
| Table（1000 行，冷挂载） | 1 | 439 → 225 | 64 → 57 |
| 典型后台页（菜单 + 筛选表单 + 分页表格） | 1 | 50 → 38 | 18 → 13 |

* perf(theme)：派生设计 token 在同一组 ConfigProvider / DesignTokenProvider / StyleProvider 下只计算一次并由所有组件实例共享；此前每个样式 hook 都会重建一整条 token 派生链，一个 Button 要付 4 次。每个组件实例的 computed 数量：Button 219 → 51，Input 263 → 65，FormItem + Input 901 → 178（依赖 `@antdv-next/cssinjs` 1.1.0）
* perf(theme)：`genStyleHooks` 只解析一次 `useToken()` 并同时交给组件样式 hook 与 CSS 变量注册；`useStyleRegister` 只保留缓存路径一个 computed，`useBaseConfig` / `useComponentBaseConfig` 改用 getter ref，`usePrefix` / `useCSP` 按配置引用记忆化
* perf(date-picker, select, menu)：封装层只向 `@v-c/picker`、`@v-c/select`、`@v-c/menu` 转发实际设置的属性，不再把整包声明属性（绝大多数是 `undefined`）展开到下层逐层归一化；DatePicker 的 props 归一化与响应式代理展开此前占挂载时间约三分之一
* perf(table)：`InternalTable` 向 `@v-c/table` 传递引用稳定的列数组、列转换函数与展开配置，`responsive` 列不存在时直接复用原列表；此前每次渲染都重建这些对象，`@v-c/table` 视为列变化而把每行每格重新渲染一遍。现在行与单元格每次挂载只渲染一次，1000 行冷挂载 439 → 225 ms
* perf(semantic)：`classes` / `styles` 只在函数形式时才解析合并后的组件属性对象，普通对象形式不再为每个实例做一次完整展开
* perf(form)：`validateDebounce` 的等待计时器在新事件到来或卸载时立即释放，每个 Form.Item 最多保留一个计时器而不是每次输入一个
* fix(cssinjs)：样式延迟卸载的 500 ms 定时器改到模块级，不再通过闭包持有已卸载组件树（computed、DOM 引用、应用根）。1000 个 Button 卸载后 300 ms 时的残留堆内存从 79 MB 降到 2.4 MB；为 Transition 保留的 500 ms 延迟不变
* perf(vc)：`@v-c/trigger` 1.1.6 的对齐 / 位置跟踪 effect 延迟到首次打开时创建，闭合状态的 Trigger 不再持有它们；`@v-c/table` 1.3.4 每行只保留一个 hover 记忆而不是每格每次渲染一个 computed，滚动条只在 `scroll.y` / `sticky` 时测量；`@v-c/picker` 1.5.2、`@v-c/select` 1.2.8、`@v-c/menu` 1.4.2、`@v-c/tooltip` 1.1.4 的各层同样只转发已设置的属性，并用 getter ref 替换逐属性 computed。每个实例的 computed 数量：Select 329 → 140，DatePicker 367 → 111，Menu 项 262 → 70，Table 行 47 → 9

**🐞 问题修复 Fixes**

* fix(form)：事件触发的校验（change / blur / focus）遵守 `validateDebounce`，`validating` 立即发布而规则延后执行；`validateFields`、`submit` 与规则检查仍然立即执行（[#981](https://github.com/antdv-next/antdv-next/pull/981)）
* fix(form)：被更新的校验、`clearValidate`、`resetField` 取代的旧异步校验结果不再写回状态；`resetField` 后的值不变时不再吞掉用户的下一次输入校验（[#977](https://github.com/antdv-next/antdv-next/pull/977)）
* fix(table)：选择列的 checkbox 按住 Shift 点击时正确触发范围选择，`rowSelection.onSelect` 收到点击事件而不是 change 事件；开启 `preserveSelectedRowKeys` 时 `onSelect` / `onSelectAll` / `onSelectMultiple` 的记录参数包含已不在当前数据里的保留行（#59449）；固定选择列表头的 `z-index` 与 ant-design 对齐（[#968](https://github.com/antdv-next/antdv-next/pull/968)）；分页、排序、筛选后滚动到首行时读取合并了 ConfigProvider `table.scroll` 的配置（[#969](https://github.com/antdv-next/antdv-next/pull/969)）
* fix(alert)：`closable` 支持对象形式的 `onClose` / `afterClose` 回调与 `disabled`，ConfigProvider 的 `alert.closeIcon` 生效，ref 暴露 `nativeElement`（[#971](https://github.com/antdv-next/antdv-next/pull/971)，#59432）；关闭按钮的语义化 class 不再重复输出，图标的语义化 class 与 React 一致（#59384）
* fix(drawer)：`extra` 渲染为 header 的直接子元素，不再嵌套在 `header-title` 里（[#975](https://github.com/antdv-next/antdv-next/pull/975)）；移除从未实现的 `afterOpenChange` 事件声明与文档（[#976](https://github.com/antdv-next/antdv-next/pull/976)）
* fix(descriptions)：bordered 模式下语义化 `classes` / `styles` 作用到单元格而不是内部 `span`，`attrs.style` 一并合并（[#972](https://github.com/antdv-next/antdv-next/pull/972)）；label / content 为空时不再渲染空的 `span`（[#973](https://github.com/antdv-next/antdv-next/pull/973)）
* fix(color-picker)：`class` / `style` 及其他 attrs 作用到触发器而不是面板（[#966](https://github.com/antdv-next/antdv-next/pull/966)）；清除颜色时 `change` 与 `update:value` 不再触发两次（[#964](https://github.com/antdv-next/antdv-next/pull/964)）；`showText` 函数与插槽收到 `{ color }` 而不是二次包裹的对象（[#962](https://github.com/antdv-next/antdv-next/pull/962)，[#963](https://github.com/antdv-next/antdv-next/pull/963)）
* fix(config-provider)：`popupMatchSelectWidth`、`popupOverflow`、`calendar`、`carousel`、`cardMeta`、`ribbon`、`warning` 配置正确下发到组件（[#967](https://github.com/antdv-next/antdv-next/pull/967)）
* fix(date-picker)：消费 ConfigProvider 的 `datePicker.allowClear` / `clearIcon` 配置（[#970](https://github.com/antdv-next/antdv-next/pull/970)）；RangePicker 读取 `DatePicker` 的本地化文案而不是 `Calendar` 的（[#978](https://github.com/antdv-next/antdv-next/pull/978)）
* fix(card)：未设置 `defaultActiveTabKey` 时使用 `tabProps.defaultActiveKey`（[#978](https://github.com/antdv-next/antdv-next/pull/978)）
* fix(cascader)：ConfigProvider 的 `cascader.clearIcon` 不再触发 `clearIcon` 已废弃的警告
* fix(dropdown, tooltip, popover)：触发器的默认插槽是纯文本或 Fragment 时自动包一层 `span`，不再因为无法挂载事件而失效（[#979](https://github.com/antdv-next/antdv-next/pull/979)）
* fix(select, dropdown, mentions)：`_InternalPanelDoNotUseOrYouWillBeFired` 纯面板不再把未声明的 attrs 泄漏到外层 `div`（[#980](https://github.com/antdv-next/antdv-next/pull/980)）
* fix(float-button)：`update:open` 只在开关状态真正变化时触发（[#983](https://github.com/antdv-next/antdv-next/pull/983)）
* fix(flex)：ConfigProvider 的 `flex.style` 作用到渲染结果（[#982](https://github.com/antdv-next/antdv-next/pull/982)）
* fix(carousel)：垂直走马灯在 RTL 下不再被镜像，`dotPlacement` 推导出的方向同样生效（#59436）
* fix(mentions, tree-select)：空状态调用 `renderEmpty` 时传入正确的组件名 `Mentions` / `TreeSelect`（#59364）
* fix(breadcrumb)：菜单项没有 `href` 时链接不再拼出 `undefined` 前缀（#59423）
* fix(tree)：DirectoryTree 使用数字 key 时 Shift 范围选择恢复正常（#59375）
* fix(transfer)：单向模式移除项时清空右侧选中项（#59428）
* fix(types)：修复 vue-tsc 在源码中报告的类型错误：`useLocale` 返回只读元组，Carousel、Table、Tag、Timeline、FormItem 的若干内部类型收紧，运行时行为不变

**📖 文档 Documentation**

* docs(table)：`scroll` 的三个子项标注支持全局配置；docs(form)：说明 `horizontal` 布局在视口不超过 `575px` 时自动改为上下排列，以及用 `labelCol` / `wrapperCol` 的 `xs` 自定义（#59398，#59417）

**🧰 工程与依赖 Infrastructure & Dependencies**

* chore(cssinjs)：`@antdv-next/cssinjs` 1.1.0 新增 `createGlobalCache` + `useGlobalCacheEntry`（可共享的响应式缓存项 + 每实例引用计数）、`createCacheToken`、`GlobalCacheEntry` 与 `UseToken` 类型导出；`onCacheRemove` 回调新增第三个参数 `StyleContextProps`，可以写成模块级函数而不必闭包持有 hook 作用域
* chore(deps)：升级 `@v-c/util` 1.3.2（新增 `pickDefined`）、`@v-c/trigger` 1.1.6、`@v-c/picker` 1.5.2、`@v-c/select` 1.2.8、`@v-c/table` 1.3.4、`@v-c/menu` 1.4.2、`@v-c/tooltip` 1.1.4、`@v-c/notification` 2.0.5（重复暂停时不再把暂停时长计入已过时间）、`@v-c/tree-select` 1.1.3
* chore(web-types)：IDE 的 web-types 改为以 `global.d.ts` 为唯一标签来源，覆盖全部 128 个全局组件（此前 25 个组件如 layout 各区块、radio、textarea、tab pane、table column 没有条目，另有 17 个 `a-参数` 之类的伪标签）；文档标题映射到真实组件，`~~prop~~` 标记为 deprecated，`extends` 支持排除父级属性，属性类型中的 markdown 转义与实体被清理（`Record<K, V>` 不再被当成 HTML 标签剥掉）；`a-textarea` 属性 3 → 24，中文描述覆盖 1603 / 1685 个属性；`global.d.ts` 补充 `AListy`、`ATableColumnGroup`、`ACheckableTagGroup`、`AMentionsOption`、`AMenuDivider` 声明（[#965](https://github.com/antdv-next/antdv-next/issues/965)）
* chore(perf)：新增 `tests/perf` 响应式计数回归测试（统计每个组件实例的 computed / watch / 子组件数量，超过基线即失败）、`pnpm bench` 浏览器基准（CDP 驱动无头 Chrome，报告冷 / 热挂载耗时、挂载堆内存、卸载后残留内存与交互耗时，`--profile` 记录 CPU profile）、`VC_LOCAL` 本地 `@v-c/*` 联调别名
* chore(sync)：ant-design 上游跟踪推进到 `820e1a8c2d`（6.6.5 之后）；测试中附带的废弃 API 用法迁移到当前 API

## V1.5.6

发布日期：2026-09-25

本次版本修复了弹层在页面存在全局过渡样式时的首帧错位问题：常见的「减弱动效」全局样式会在系统开启减少动态效果时生效（例如 Windows 关闭了「动画效果」），此时 Dropdown、Select、Tooltip 等靠右或靠下对齐的弹层，打开的第一帧会先出现在视口边缘再跳回原位。同时升级了一批 `@v-c/*` 基础组件：时间面板支持键盘操作和读屏语义，Dropdown 的 Tab 键与 `autoFocus` 可以把焦点移入菜单，DatePicker 的默认 dayjs 配置可以在 Node 原生 ESM 下加载；另外修复了 Collapse 的 `v-model:active-key` 不更新的问题，并新增导出 Menu 的事件类型。

**✨ 新功能 Features**

* feat(time-picker, date-picker)：时间面板支持键盘操作，上下方向键移动光标并跳过禁用项，Enter / 空格选中；时间列与选项补充 `listbox` / `option` 读屏语义和本地化标签（依赖 `@v-c/picker` 1.5.0）
* feat(listy)：`rowKey` 为函数时，第二个参数传入该项在 `items` 中的索引，分组不会改变这个索引（依赖 `@v-c/listy` 1.2.0）
* feat(menu)：导出 `MenuInfo`、`SelectInfo` 事件类型（[#961](https://github.com/antdv-next/antdv-next/pull/961)，[#693](https://github.com/antdv-next/antdv-next/issues/693)）

**🐞 问题修复 Fixes**

* fix(trigger)：页面存在全局 `transition-duration` 时（例如常见的 `prefers-reduced-motion` 重置样式），靠右或靠下对齐的弹层（`bottomRight` 的 Dropdown、`top` 的 Tooltip 等）打开的第一帧不再出现在视口边缘；此前 Tooltip 的这一帧还可能让页面短暂出现滚动条（依赖 `@v-c/trigger` 1.1.5）
* fix(dropdown)：弹层打开后按 Tab 会把焦点移入菜单（此前会直接关闭弹层），菜单外层有包裹元素时同样生效；`autoFocus` 生效，且聚焦时不会滚动页面，与 antd 行为一致（依赖 `@v-c/dropdown` 1.1.1）
* fix(menu)：通过 ref 调用 `focus()` 不再报错（依赖 `@v-c/menu` 1.4.1）
* fix(date-picker)：默认的 dayjs 日期配置可以在 Node 原生 ESM 下加载（例如 SSR 时依赖被外部化），不再报 `ERR_MODULE_NOT_FOUND`（依赖 `@v-c/picker` 1.5.0）
* fix(collapse)：`v-model:active-key` 双向绑定的值正常更新（[#960](https://github.com/antdv-next/antdv-next/pull/960)）

**📖 文档 Documentation**

* docs(faq)：新增[「为什么弹层没有动画，或者打开时先闪到视口边缘再归位？」](/docs/vue/faq-cn#popup-animation-missing-with-reduced-motion)，说明减弱动效全局样式的影响、触发它的系统设置、排查方法与处理方式

**🧰 工程与依赖 Infrastructure & Dependencies**

* chore(deps)：升级 `@v-c/trigger` 1.1.5、`@v-c/util` 1.3.1、`@v-c/menu` 1.4.1、`@v-c/dropdown` 1.1.1、`@v-c/listy` 1.2.0、`@v-c/picker` 1.5.0。其中 `@v-c/util` 的 `dynamicCSS` 在页面缺少 `<head>` / `<body>` 时不再报错，`set` 删除嵌套值时不再修改原对象
* chore(build)：UMD 产物中 `dayjs` 及其插件、语言包的全局变量名改为直接读取自 dayjs 自身的 UMD 文件，与 CDN 上的 dayjs 产物保持一致（`@v-c/picker` 1.5.0 起以带 `.js` 后缀的路径引入 dayjs 插件）；构建后的浏览器产物校验会逐一核对 UMD 产物中每个外部依赖读取的全局变量，遇到未配置全局变量的外部依赖时构建直接失败，不再由打包工具猜测变量名

## V1.5.5

发布日期：2026-09-25

本次版本将 ant-design 上游跟踪推进到 **6.6.5** 之后的 master（`2a04506177`），并开始跟踪 `ant-design/cssinjs-util`。Table 支持拖拽调整列宽，Tabs 新增 `scrollPosition`，Message 支持 `stack` 堆叠，Splitter 折叠支持动画；`@antdv-next/cssinjs` 同步发布 1.0.7，`genStyleHooks` 新增 `extraCssVarPrefixCls`，CSS 变量样式补上 CSP `nonce`。同时集中修复了一批 Vue 适配问题：`<a-table-column>` 的 kebab-case 属性不生效、string / 数组形式的 `style` 报错、多个组件的属性泄漏到 DOM、Avatar / Alert / Breadcrumb / Cascader / Card 等组件的插槽与事件不生效，以及 Checkbox / Radio 的 `id`、`name` 与 `blur` 未作用到原生 input 的问题。

**✨ 新功能 Features**

* feat(table)：列支持 `resizable` 拖拽调整宽度，新增 `resizeColumn` 事件 `(width, column, columnKey)`，`minWidth` 作为拖拽下限；分组列不支持 `resizable`，由叶子列调整（[#327](https://github.com/antdv-next/antdv-next/issues/327)）
* feat(tabs)：新增 `scrollPosition` 属性，控制切换标签时激活标签的滚动对齐方式（[#954](https://github.com/antdv-next/antdv-next/pull/954)、[#916](https://github.com/antdv-next/antdv-next/pull/916)，#39433）
* feat(message)：新增 `stack` 堆叠配置，同时修复语义化 `list` 的 class / style 转发及 Holder 配置的响应性（[#927](https://github.com/antdv-next/antdv-next/pull/927)）
* feat(splitter)：新增 `collapsible.motion`，开启后折叠动画使用全局 `motionDurationSlow` 与 `motionEaseInOut` token（[#913](https://github.com/antdv-next/antdv-next/pull/913)）
* feat(cssinjs)：`genStyleHooks` 新增 `extraCssVarPrefixCls` 选项，可传数组或 `({ prefixCls, rootCls }) => string[]`，为额外的 class 注入组件 CSS 变量；函数形式在 `prefixCls` 变化时会重新计算（ant-design/cssinjs-util#36、#37）

**🐞 问题修复 Fixes**

* fix(table)：`<a-table-column>` 使用 kebab-case 属性（如 `data-index`、`min-width`）时正确解析，不再渲染出空单元格；只写 `resizable` 不带值时视为 `true`（[#945](https://github.com/antdv-next/antdv-next/pull/945)）
* fix(table)：开启 `preserveSelectedRowKeys` 时翻页选择不再让 `rowSelection.onChange` 丢失初始选中记录（[#881](https://github.com/antdv-next/antdv-next/pull/881)）；支持通过 Table 的 `pagination.classes` / `pagination.styles` 配置分页的语义化样式（[#849](https://github.com/antdv-next/antdv-next/pull/849)）；RTL 只由 ConfigProvider 的 `direction` 决定，与 ant-design 一致（[#907](https://github.com/antdv-next/antdv-next/pull/907)）；被 `responsive` 隐藏的列仍然应用受控 `filteredValue`（[#886](https://github.com/antdv-next/antdv-next/pull/886)，#59198）
* fix(card)：内嵌 Tabs 的类名更正为 `ant-card-head-tabs`，覆盖样式重新生效（[#937](https://github.com/antdv-next/antdv-next/pull/937)）；语义化 `classes` / `styles` 函数收到解析后的 `variant`（[#939](https://github.com/antdv-next/antdv-next/pull/939)）；`tabBarExtraContent` 插槽优先于同名 prop（[#941](https://github.com/antdv-next/antdv-next/pull/941)）
* fix(avatar)：图片加载失败时回退显示 `icon` 或默认插槽内容（[#889](https://github.com/antdv-next/antdv-next/pull/889)），仅修改 `srcSet` 时也会重置回退状态（[#908](https://github.com/antdv-next/antdv-next/pull/908)）；点击时正确触发 `click` 事件（[#906](https://github.com/antdv-next/antdv-next/pull/906)）；ref 暴露 `nativeElement`，并导出 `AvatarRef` 类型（[#909](https://github.com/antdv-next/antdv-next/pull/909)）
* fix(badge)：RTL 下水平 `offset` 方向不再相反（[#912](https://github.com/antdv-next/antdv-next/pull/912)）；水平方向的小数偏移值不再被截断（[#948](https://github.com/antdv-next/antdv-next/pull/948)，#59314）；`text="0"` 且未设置 `showZero` 时隐藏（[#911](https://github.com/antdv-next/antdv-next/pull/911)）
* fix(cascader)：`loadingIcon` 属性生效并支持 `loadingIcon` 插槽（[#946](https://github.com/antdv-next/antdv-next/pull/946)）；顶层 `clearIcon` 生效（[#953](https://github.com/antdv-next/antdv-next/pull/953)）；`dropdownStyle` 不再泄漏为 DOM 属性（[#952](https://github.com/antdv-next/antdv-next/pull/952)）
* fix(alert)：`icon` 插槽生效，不再始终回退为默认图标（[#898](https://github.com/antdv-next/antdv-next/pull/898)）；设置自定义 `prefixCls` 时关闭动画正常播放（[#899](https://github.com/antdv-next/antdv-next/pull/899)）
* fix(breadcrumb)：点击面包屑项时触发 `clickItem` 事件（[#928](https://github.com/antdv-next/antdv-next/pull/928)）；菜单项的 `label` 优先于 `title`（[#929](https://github.com/antdv-next/antdv-next/pull/929)）
* fix(input)：运行时从 borderless 切换 variant 时不再闪现边框（[#862](https://github.com/antdv-next/antdv-next/pull/862)，#59269）；恢复 Input.Password 显隐切换图标的样式（[#938](https://github.com/antdv-next/antdv-next/pull/938)，#57271）
* fix(input-number)：`allowClear` 的行为与清除图标样式对齐 Input，支持 ConfigProvider 配置，并修复 controls、suffix 与 spinner 模式下的布局（[#876](https://github.com/antdv-next/antdv-next/pull/876)，#59251）
* fix(date-picker, time-picker)：`#prefix` 插槽正常渲染；RangePicker 插槽类型补全并新增导出 `TimeRangePickerSlots`，使用已废弃的 `addon` 插槽时同样给出警告（[#863](https://github.com/antdv-next/antdv-next/pull/863)）
* fix(upload)：`customRequest` 与 `defaultRequest` 的类型允许返回 `{ abort }` 句柄（#59382）；未注册预览处理时文件名不再是可聚焦的按钮（[#924](https://github.com/antdv-next/antdv-next/pull/924)，#59295）；`Upload.Dragger` 未设置 `height` 时保留 `style` 中的高度，数字 `height` 按像素生效（[#923](https://github.com/antdv-next/antdv-next/pull/923)，#59319）
* fix(transfer)：开启搜索后 Shift 多选只作用于过滤结果（[#947](https://github.com/antdv-next/antdv-next/pull/947)，#59348）；`dataSource` 的 key 类型变化时清理残留选中项（[#886](https://github.com/antdv-next/antdv-next/pull/886)，#59166）；`footer` 回调与插槽始终能拿到 `{ direction }`（[#922](https://github.com/antdv-next/antdv-next/pull/922)，#59303）
* fix(tree)：DirectoryTree 的 Shift 范围选择跳过 `disabled` 与 `selectable: false` 的节点（#59341）
* fix(typography)：可编辑且 `triggerType` 包含 `'text'` 时，点击文本进入编辑的同时仍然触发 `click` 事件（#59325）
* fix(checkbox, radio)：CheckboxGroup 的 `change` / `update:value` 不再包含已移除选项的值，`value` 或 `skipGroup` 变化时正确维护选项注册（[#894](https://github.com/antdv-next/antdv-next/pull/894)）；Checkbox 与 Radio 的 `id`、`name` 作用到原生 `<input>`，`blur` 事件正常触发，Form 的 `validateTrigger: 'blur'` 随之生效（依赖 `@v-c/checkbox` 1.0.2）
* fix：Result、Message、Notification、Avatar、Modal 的内容节点支持数字 `0`，不再回退为内置图标（[#917](https://github.com/antdv-next/antdv-next/pull/917)，#59153）；Form.Item 的 `extra`（[#920](https://github.com/antdv-next/antdv-next/pull/920)，#59289）与 Descriptions 的 `title` / `extra`（[#919](https://github.com/antdv-next/antdv-next/pull/919)，#59125）为 `0` 时正常渲染
* fix：传入 string 或数组形式的 `style` 时，Avatar、Modal、Tree、Transfer、Typography 不再样式失效或报错（[#943](https://github.com/antdv-next/antdv-next/pull/943)）；FloatButton、Listy、Tour 的 `style` 类型放宽为 `StyleValue`（[#955](https://github.com/antdv-next/antdv-next/pull/955)）
* fix(rate, carousel, collapse)：Rate 的 `size`（[#902](https://github.com/antdv-next/antdv-next/pull/902)）、Carousel 的 `effect`（[#942](https://github.com/antdv-next/antdv-next/pull/942)）、Collapse 面板的 `content`（[#959](https://github.com/antdv-next/antdv-next/pull/959)）不再泄漏为 DOM 属性；Rate 的 `direction` 与 Carousel 的 `verticalSwiping` 从类型中移除，二者始终分别由 ConfigProvider 与 `vertical` 决定（#59379、#59366）
* fix(color-picker)：渲染预设时不再修改用户传入的配置（[#857](https://github.com/antdv-next/antdv-next/pull/857)，#59272）；`disabled` 时清除按钮不可点击、不可聚焦，也不再显示 hover 高亮（[#886](https://github.com/antdv-next/antdv-next/pull/886)，#59164）
* fix(notification)：通过 `useNotification` 与 ConfigProvider 配置的 `list` / `listContent` 语义化 class 与 style 生效（[#936](https://github.com/antdv-next/antdv-next/pull/936)）
* fix(button)：`variant="solid"` 恢复为实心主色，不再回退成 outlined（[#934](https://github.com/antdv-next/antdv-next/pull/934)）
* fix(tabs)：Tabs 继承 ConfigProvider 的 `direction`，App 内的 RTL 布局恢复正常（[#884](https://github.com/antdv-next/antdv-next/pull/884)）
* fix(tour)：按钮回调能收到点击事件（[#949](https://github.com/antdv-next/antdv-next/pull/949)，#59332）
* fix(anchor)：修复外链跳转、链接级 `targetOffset` 的高亮判断，以及连续点击时滚动动画相互竞争的问题（[#900](https://github.com/antdv-next/antdv-next/pull/900)）
* fix(auto-complete)：通过 ref 可以调用 `focus()`、`blur()` 与 `scrollTo()`（[#905](https://github.com/antdv-next/antdv-next/pull/905)）
* fix(splitter)：容器尺寸变化后，面板尺寸重新遵守 `min` / `max` 限制（[#886](https://github.com/antdv-next/antdv-next/pull/886)，#59084）
* fix(skeleton)：元素的数字尺寸按像素生效（[#865](https://github.com/antdv-next/antdv-next/pull/865)）
* fix(statistic)：`precision` 为 `NaN` 时正确格式化，非函数的 `valueRender` 不再抛错（[#933](https://github.com/antdv-next/antdv-next/pull/933)）
* fix(affix)：修复 `lazyUpdatePosition` 中样式比较恒为 `false` 的问题，滚动时不再重复测量（[#896](https://github.com/antdv-next/antdv-next/pull/896)）
* fix(theme)：`fontHeight`、`fontHeightSM`、`fontHeightLG` 跟随自定义的 `fontSize` / `lineHeight` 变化（[#918](https://github.com/antdv-next/antdv-next/pull/918)，#59298）
* fix(tooltip)：`motion` 类型收窄为实际支持的 `{ name?: string }`（[#926](https://github.com/antdv-next/antdv-next/pull/926)，#59288）
* fix(drawer)：使用已废弃的 `destroyOnClose` 时正确告警并提示改用 `destroyOnHidden`（[#921](https://github.com/antdv-next/antdv-next/pull/921)，#59299）；更正 Drawer、Cascader、Select、TreeSelect、Button、Slider 中指向错误的废弃警告与标注（[#935](https://github.com/antdv-next/antdv-next/pull/935)）；警告文案与注释中不再残留上游版本号和 React 引用（[#944](https://github.com/antdv-next/antdv-next/pull/944)）
* fix(float-button, mentions)：`BackTopProps` 与 Mentions 的 `OptionProps` 标注为废弃，新增 `FloatButtonBackTopProps` 别名（[#886](https://github.com/antdv-next/antdv-next/pull/886)，#58949）
* fix(locale)：补齐多个语言包缺失的 DatePicker 占位符与 Carousel 无障碍文案（[#950](https://github.com/antdv-next/antdv-next/pull/950)，#59351）
* fix(cssinjs)：开启 CSP 时，组件 CSS 变量的 style 标签同样带上 `nonce`（ant-design/cssinjs-util#38）

**📖 文档 Documentation**

* docs：中英文文档的标题层级与锚点完全对齐，中文标题统一使用与英文相同的锚点 id，搜索索引生成的锚点与页面一致（[#957](https://github.com/antdv-next/antdv-next/pull/957)）
* docs：统一语义化 class 术语与 Semantic DOM 标题（[#874](https://github.com/antdv-next/antdv-next/pull/874)、[#872](https://github.com/antdv-next/antdv-next/pull/872)）；规范组件版本标记并清理残留的上游版本引用（[#877](https://github.com/antdv-next/antdv-next/pull/877)、[#895](https://github.com/antdv-next/antdv-next/pull/895)）；修正语义化预览的高亮、边框、占位符、清除按钮与弹层覆盖（[#914](https://github.com/antdv-next/antdv-next/pull/914)、[#871](https://github.com/antdv-next/antdv-next/pull/871)、[#870](https://github.com/antdv-next/antdv-next/pull/870)、[#869](https://github.com/antdv-next/antdv-next/pull/869)、[#904](https://github.com/antdv-next/antdv-next/pull/904)、[#856](https://github.com/antdv-next/antdv-next/pull/856)、[#867](https://github.com/antdv-next/antdv-next/pull/867)）；补全 Mentions 的 API 文档与弹层语义化预览（[#910](https://github.com/antdv-next/antdv-next/pull/910)）；Tooltip 补充布局变化后重新对齐弹层的说明（[#925](https://github.com/antdv-next/antdv-next/pull/925)，#59304）
* docs：Button 的 loading 示例演示末尾图标（[#873](https://github.com/antdv-next/antdv-next/pull/873)），icon 示例同时展示 `icon` 属性与 `#icon` 插槽（[#930](https://github.com/antdv-next/antdv-next/pull/930)），并改写 danger 示例说明（[#890](https://github.com/antdv-next/antdv-next/pull/890)）；Checkbox 分组示例各组可独立切换（[#887](https://github.com/antdv-next/antdv-next/pull/887)）；QRCode 示例改用项目 logo（[#878](https://github.com/antdv-next/antdv-next/pull/878)）；Table 补充可调整列宽需使用数字宽度的说明
* docs：修正 Divider `plain` 的默认值（[#861](https://github.com/antdv-next/antdv-next/pull/861)）与 Masonry 英文文档中导致搜索索引构建失败的 frontmatter（[#891](https://github.com/antdv-next/antdv-next/pull/891)）；组件总览搜索无结果时显示 Not Found（[#868](https://github.com/antdv-next/antdv-next/pull/868)），中文总览页恢复边框光效（[#866](https://github.com/antdv-next/antdv-next/pull/866)）；提取文档标题元数据（[#864](https://github.com/antdv-next/antdv-next/pull/864)）；示例容器包裹 ThemeProvider，消除注入警告（[#882](https://github.com/antdv-next/antdv-next/pull/882)）

**🧰 工程与依赖 Infrastructure & Dependencies**

* chore(sync)：将 ant-design 上游跟踪推进到 **6.6.5** 之后的 master `2a04506177`，同步 6.6.4、6.6.5 及之后适用于 Vue 实现的修复；新增跟踪 `ant-design/cssinjs-util`，同步至 v2.1.2
* chore(deps)：`@antdv-next/cssinjs` 发布 1.0.7，包含上述 `extraCssVarPrefixCls` 与 CSP `nonce` 改动
* chore(deps)：升级 `@v-c/*`，包括 `@v-c/tabs` 1.4.2（`scrollPosition`）、`@v-c/table` 1.3.3（列宽拖拽）、`@v-c/checkbox` 1.0.2、`@v-c/slider` 1.1.4（pushable 相关修复）、`@v-c/virtual-list` 1.1.2（修复 Tree 虚拟滚动下拖拽结束后仍在自动滚动）、`@v-c/mentions` 1.2.3（恢复未传 `filterOption` 时的默认筛选）、`@v-c/trigger` 1.1.4（目标元素移动后弹层重新对齐）、`@v-c/mutate-observer` 1.0.3、`@v-c/util` 1.3.0 等（[#916](https://github.com/antdv-next/antdv-next/pull/916)、[#932](https://github.com/antdv-next/antdv-next/pull/932)）
* chore(build)：`vite-plugin-tsx-resolve-types` 升级到 1.1.2 并启用 `ignoreTypes`，事件处理器类型不再被解析为运行时 props；UnoCSS 升级到 66.10.5（[#956](https://github.com/antdv-next/antdv-next/pull/956)）
* ci：包体积报告只比较最终的 `antd.js` / `antd.esm.js` 产物，并对所有 PR 运行（[#860](https://github.com/antdv-next/antdv-next/pull/860)）；PR 标题语义检查配置类型白名单（[#931](https://github.com/antdv-next/antdv-next/pull/931)）
* test：cssinjs hydration 测试适配 Vitest 5；移除基于源码文本断言的 Calendar 农历测试（[#903](https://github.com/antdv-next/antdv-next/pull/903)）

## V1.5.4

发布日期：2026-09-10

本次版本将 ant-design 上游跟踪推进到 **6.6.3**（`5d20a26a2b`）。InputNumber 新增 `allowClear` 清除能力并修复 `defaultValue` 失效；尺寸命名统一为 `medium`（`middle` 继续兼容）；`@v-c/*` 基础组件整体升级，Dropdown 内部迁移到 `open` / `onOpenChange` API。同时集中同步了一批上游修复：Modal 取消按钮回调、遮罩配置被回写、Segmented 选中文字颜色滞后、DirectoryTree 非受控展开、数字 `0` 内容误判为空等问题，以及多语言与无障碍补齐。测试基础设施升级到 Vitest 5。

**✨ 新功能 Features**

* feat(input-number)：新增 `allowClear` 属性（支持 `{ clearIcon, disabled, label }` 对象配置）、`clearIcon` 插槽、`clear` 事件以及 `clear` 语义化 class / style，并补充清除按钮样式；同时修复 `defaultValue` 从未透传给底层组件、导致初始值不显示的问题
* feat：组件尺寸统一使用 `medium` 命名，文档与示例中的 `middle` 全部更新；Card 的 `size="default"` 标记为废弃，请改用 `medium`（[#810](https://github.com/antdv-next/antdv-next/pull/810)）
* feat(slider)：支持 `ariaDescribedByForHandle`，为滑块手柄提供 `aria-describedby` 关联
* feat(docs)：文档站新增 `/design.md` 页面与静态文件，作为 AI Agent 消费的设计规范单一来源

**🐞 问题修复 Fixes**

* fix(modal)：`cancelButtonProps.onClick` 存在时不再覆盖 `onCancel`，两者都会被调用（#59255）
* fix(modal, drawer)：`mask` 传入对象时不再回写用户对象的 `closable`，复用同一配置对象的多个弹层不会互相影响（[#826](https://github.com/antdv-next/antdv-next/pull/826)，#59233）
* fix(form)：垂直布局下 `Form.Item` 控件区域不再被压缩（#59263）
* fix(table)：虚拟滚动表格的单元格内容垂直居中（#59260）；树形筛选支持空字符串值（[#809](https://github.com/antdv-next/antdv-next/pull/809)，#59141）
* fix(tabs)：`styles.popup.root` 正确作用于“更多”下拉弹层（#59221）
* fix(segmented)：选中项文字颜色与滑块动画同步切换，不再滞后（#59046，依赖 `@v-c/segmented` 1.0.5）
* fix(descriptions)：`key` 为 `0` 的条目在重排后保留内部状态（#59064）
* fix(tree)：DirectoryTree 在 `expandedKeys` 未传入时同步内部展开状态，Shift 范围选择不再使用过期状态（#59076）
* fix(watermark)：裁剪尺寸为 `0` 时跳过绘制，避免零尺寸 canvas 报错（#59077）
* fix(menu)：横向菜单标题下划线不再拦截鼠标，沿底边移动到子菜单时不会意外收起（#59088）
* fix(drawer)：仅传入 `extra` 时也会渲染头部，`title` / `extra` 为 `0` 时同样生效（#59089）
* fix(alert, empty, statistic)：标题、描述、操作区、前后缀等内容为数字 `0` 时正确渲染（#59094、#59101）
* fix(skeleton, steps)：Skeleton 图片占位 SVG 对辅助技术隐藏；Steps 进度图标标记为 `progressbar`（[#851](https://github.com/antdv-next/antdv-next/pull/851)、[#819](https://github.com/antdv-next/antdv-next/pull/819)，#59107、#59073）
* fix(config-provider)：嵌套或隔离的主题配置继承 `zeroRuntime`（[#844](https://github.com/antdv-next/antdv-next/pull/844)，#59250）
* fix(input)：Search 自定义 `enterButton` 的 `onMousedown` / `onClick` 处理器得以保留且不再重复触发（[#832](https://github.com/antdv-next/antdv-next/pull/832)，#59180）；Password 在受控 `visibilityToggle.visible` 下不再自行切换（[#808](https://github.com/antdv-next/antdv-next/pull/808)，#59168）；Password 与 Tag 忽略长按产生的重复按键（[#802](https://github.com/antdv-next/antdv-next/pull/802)、[#803](https://github.com/antdv-next/antdv-next/pull/803)，#59135、#59134）
* fix(tag)：CheckableTag.Group 受控 `value` 为 `null` 时正确清空选中
* fix(float-button)：hover 触发的菜单在触发器与弹层之间加入不可见桥接区域，鼠标移动过程中不再闪烁（[#836](https://github.com/antdv-next/antdv-next/pull/836)）
* fix(breadcrumb)：不再修改用户传入的 `menu` 配置对象（[#842](https://github.com/antdv-next/antdv-next/pull/842)）
* fix(anchor)：`click` 事件参数类型与命名对齐为 `(e, link: { title, href })`（[#843](https://github.com/antdv-next/antdv-next/pull/843)）
* fix(radio)：语义化 `classes` / `styles` 回调收到正确的 `checked` 与 `disabled` 状态（[#815](https://github.com/antdv-next/antdv-next/pull/815)）
* fix(dropdown, select, cascader, tree-select, auto-complete)：`popupRender` 返回字符串、数组等非元素节点时正常渲染，类型放宽为任意 `VueNode`（[#817](https://github.com/antdv-next/antdv-next/pull/817)，#59207）
* fix(date-picker, locale)：德语使用 `DD.MM.YYYY` 日期格式（[#831](https://github.com/antdv-next/antdv-next/pull/831)，#59151）；补齐 32 种语言的年/季/月/周占位符（[#822](https://github.com/antdv-next/antdv-next/pull/822)，#59219）；45 种语言新增 Carousel 前后切换的无障碍文案（[#823](https://github.com/antdv-next/antdv-next/pull/823)，#59218）；修正繁体中文的“確定”与“漸層色”用词（#59129）

**📖 文档 Documentation**

* docs：对齐全部组件的中英文文档结构与 API 表，修复 Cascader、Collapse、Icon、Input、Layout 等页面的中英不一致，以及失效的标题锚点（[#853](https://github.com/antdv-next/antdv-next/pull/853)、[#850](https://github.com/antdv-next/antdv-next/pull/850)、[#846](https://github.com/antdv-next/antdv-next/pull/846)、[#852](https://github.com/antdv-next/antdv-next/pull/852)、[#821](https://github.com/antdv-next/antdv-next/pull/821)）
* docs：统一各组件 `openChange` 回调的参数命名（[#827](https://github.com/antdv-next/antdv-next/pull/827)，#59236）；ConfigProvider 补充 `listy` 组件配置（[#812](https://github.com/antdv-next/antdv-next/pull/812)，#59202）；i18n 文档补充 es_US 与 sq_AL（[#816](https://github.com/antdv-next/antdv-next/pull/816)）；修正 Table 筛选图标默认值（[#818](https://github.com/antdv-next/antdv-next/pull/818)）、Grid / Splitter API 元数据（[#828](https://github.com/antdv-next/antdv-next/pull/828)）、Breadcrumb `itemRender` 插槽签名（[#841](https://github.com/antdv-next/antdv-next/pull/841)）、Rate `defaultValue`（[#837](https://github.com/antdv-next/antdv-next/pull/837)）、Badge `count`（[#820](https://github.com/antdv-next/antdv-next/pull/820)）、Alert 文档（[#830](https://github.com/antdv-next/antdv-next/pull/830)）与 Statistic 毫秒用词（#59102）
* docs：FAQ 新增 SVG 图标对齐说明与 Vue 可渲染内容行为说明（[#829](https://github.com/antdv-next/antdv-next/pull/829)、[#807](https://github.com/antdv-next/antdv-next/pull/807)）；对齐快速上手指南（[#825](https://github.com/antdv-next/antdv-next/pull/825)）；Icons 页面正确归类品牌图标变体（[#811](https://github.com/antdv-next/antdv-next/pull/811)）
* docs(site)：文档站改用共享的 `@antdv-next/docs-plugins` 与 CodeDemo 组件（[#797](https://github.com/antdv-next/antdv-next/pull/797)、[#824](https://github.com/antdv-next/antdv-next/pull/824)）；修复赞助按钮禁用时仍弹出气泡、pro-components 链接与 awesome 页面（[#848](https://github.com/antdv-next/antdv-next/pull/848)、[#847](https://github.com/antdv-next/antdv-next/pull/847)）；补充 404 兜底路由

**🧰 工程与依赖 Infrastructure & Dependencies**

* chore(sync)：将 ant-design 上游跟踪位置推进到 **6.6.3** 的 `5d20a26a2b`，同步本版本适用于 Vue 实现的修复
* chore(deps)：升级 `@v-c/util` 1.2.0、`@v-c/dropdown` 1.1.0、`@v-c/picker` 1.4.0、`@v-c/input-number` 1.1.0、`@v-c/upload` 1.1.0、`@v-c/listy` 1.1.0、`@v-c/menu` 1.4.0、`@v-c/table` 1.3.0、`@v-c/tabs` 1.3.1、`@v-c/tree` 1.2.2、`@v-c/notification` 2.0.4、`@v-c/select` 1.2.6 等基础组件；Dropdown 内部改用 `open` / `onOpenChange`，DatePicker 内部改用 `suffix` 传递后缀图标，对外 API 不变
* chore(test)：测试框架升级到 Vitest 5.0.0（含 `@vitest/ui`、`@vitest/coverage-v8`），Vite 8.3、`@vue/test-utils` 2.5
* ci：新增包体积报告工作流并支持 fork PR，体积检查排除 locale 产物（[#801](https://github.com/antdv-next/antdv-next/pull/801)、[#838](https://github.com/antdv-next/antdv-next/pull/838)、[#855](https://github.com/antdv-next/antdv-next/pull/855)）

## V1.5.3

发布日期：2026-08-29

本次版本将 ant-design 上游跟踪推进到 **6.6.2**（`621b63dff5`），集中同步了一轮稳定性、类型与无障碍修复。组件层面重点处理数字 `0` 内容被误判为空、Grid 响应式对齐类残留、Checkbox 禁用状态优先级、Select / AutoComplete 弹层事件透传、Upload GIF 预览资源释放，以及 Menu 收起动画和 Image RTL 导航等问题。文档站同时补充 CLI、MCP 与 AI Agent 集成指南，并改为在构建阶段生成贡献者数据。

**🐞 问题修复 Fixes**

* fix：Breadcrumb 分隔符、Card 标题/附加内容/封面与 Meta、FloatButton 内容、Segmented 标签和 Tag 内容现在都能正确渲染数字 `0`；Form 标签同样不再将 `0` 误判为空（[#789](https://github.com/antdv-next/antdv-next/pull/789)、[#784](https://github.com/antdv-next/antdv-next/pull/784)，#59117、#59079）
* fix(grid)：响应式 `align` / `justify` 配置切换到未命中的断点或被清空时，会移除旧的对齐 class，不再保留过期布局状态（[#781](https://github.com/antdv-next/antdv-next/pull/781)，#59066）
* fix(checkbox)：Checkbox 自身的 `disabled` 优先级高于 Checkbox.Group，组级配置又高于 ConfigProvider 全局禁用上下文，因此局部组件可以正确覆盖外层状态（[#788](https://github.com/antdv-next/antdv-next/pull/788)，#59109）
* fix(table)：可排序表头会保留通过 `onHeaderCell` 提供的自定义 `keydown` 处理器，同时继续支持内置键盘排序行为（[#783](https://github.com/antdv-next/antdv-next/pull/783)，#59078）
* fix(transfer)：当搜索结果全部禁用时禁用“全选”，避免展示可操作但不会产生有效选择的控件（[#790](https://github.com/antdv-next/antdv-next/pull/790)，#59121）
* fix(upload)：生成 GIF 缩略图后及时释放临时 canvas，避免反复预览时积累无用画布资源（[#791](https://github.com/antdv-next/antdv-next/pull/791)，#59137）
* fix(select, auto-complete)：内部 `onPopupVisibleChange` 不再作为公开属性或 DOM attrs 向下透传；AutoComplete 会根据实际监听器正确派发 `openChange` 或兼容的 `dropdownVisibleChange`（[#792](https://github.com/antdv-next/antdv-next/pull/792)，#59142）
* fix(tag)：CheckableTag.Group 的组件级 `classes` / `styles` 优先于 ConfigProvider 中继承的语义化配置，局部定制不再被全局样式覆盖（[#785](https://github.com/antdv-next/antdv-next/pull/785)，#59087）
* fix(dropdown, menu)：Dropdown 以 hover 触发且内容包含 SubMenu 时，鼠标从子菜单弹层直接移到页面空白处后，一级弹层会正常自动收起；同时将内联菜单收起时的 padding 过渡覆盖限制在根级菜单项，其他菜单模式继续保留原有动画（[#793](https://github.com/antdv-next/antdv-next/issues/793)、[#795](https://github.com/antdv-next/antdv-next/pull/795)，#59085）
* fix(image)：PreviewGroup 使用与方向一致的合并图标配置，RTL 模式下“上一张”显示右箭头、“下一张”显示左箭头（[#796](https://github.com/antdv-next/antdv-next/pull/796)，#59145）
* fix(steps)：将 Steps 面板箭头标记为装饰元素并对辅助技术隐藏，避免屏幕阅读器朗读无意义内容（[#787](https://github.com/antdv-next/antdv-next/pull/787)，#59105）
* fix(alert)：ConfigProvider 中 Alert 的全局 `closable` 配置收窄为实际支持的类型，避免声明允许但运行时无法生效的属性（[#786](https://github.com/antdv-next/antdv-next/pull/786)，#59100）

**📖 文档 Documentation**

* docs：新增中英文 CLI 使用指南、MCP 接入说明与面向 AI Agent 的组件库使用指南，补齐相关文档菜单
* docs(site)：贡献者数据改为在文档构建阶段通过 GitHub API 生成静态 JSON，提升贡献者列表的准确性与页面加载稳定性（[#779](https://github.com/antdv-next/antdv-next/pull/779)）
* fix(docs)：修复 Listy 拖拽排序演示的异常交互，并补充对应测试（[#770](https://github.com/antdv-next/antdv-next/pull/770)）
* docs：移除 FloatButton、Modal 与 Tooltip 文档中并不存在的 `update:open` 事件条目

**🧰 工程与依赖 Infrastructure & Dependencies**

* chore(sync)：将 ant-design 上游跟踪位置推进到 **6.6.2** 的 `621b63dff5`，同步本版本适用于 Vue 实现的修复
* chore(deps)：升级 `@v-c/menu` 至 1.3.1、`@v-c/trigger` 至 1.1.1，修复 hover 触发菜单的收起行为
* test(transfer)：补充空结果后分页仍停留在有效页码的回归覆盖（[#782](https://github.com/antdv-next/antdv-next/pull/782)，#59074）

## V1.5.2

发布日期：2026-08-21

本次版本将 ant-design 上游同步推进到 **6.6.1** 之后的 `e216c46b1e`。更新重点是稳定性与可访问性：Form 修复快速校验抖动、垂直布局偏移和条件子节点被重挂载；Table、Transfer、Anchor、Radio 等组件修正重复回调或交互语义；Carousel、Modal、Notification 与 Upload 补齐本地化的无障碍标签。同时，发布包开始携带设计 token 元数据，方便主题工具直接消费。

**✨ 新功能 Features**

* feat(build)：在发布包的 `dist/version` 中提供 `token.json` 与 `token-meta.json`，并开放 `antdv-next/version/token.json`、`antdv-next/version/token-meta.json` 导出路径，便于主题编辑器和设计工具读取 token 数据
* feat(carousel)：默认前后切换按钮的 `aria-label` 接入 ConfigProvider locale，不再固定使用英文 `prev` / `next`（#59014）

**🐞 问题修复 Fixes**

* fix(form)：快速切换校验错误时保留已补偿的底部间距，避免表单高度抖动（#59008）；垂直布局继续遵循 Form 的 `labelCol.offset`（#58981）
* fix(form)：FormItem 始终保持子节点数组结构稳定，条件渲染相邻节点时不再重挂载表单控件，避免输入状态和组件内部状态意外丢失（[#764](https://github.com/antdv-next/antdv-next/pull/764)）
* fix(form, locale)：修正数字、字符串与数组 `min` 校验消息中的占位符（#58965）
* fix(table)：筛选菜单关闭时不再重复触发回调；自定义 `filterDropdown` 继续由调用方控制关闭与确认语义；隐藏表头时首行恢复圆角（#59023、#57035）
* fix(transfer)：单向模式的移除按钮遵循组件级 `locale.remove`；点击清除搜索框时 `onSearch` 仅触发一次（#58955、#59016）
* fix(upload)：异步移除文件期间新加入的文件不再被旧状态覆盖；预览、下载和移除操作使用本地化的 `title` 与 `aria-label`（[#724](https://github.com/antdv-next/antdv-next/pull/724)，#58953）
* fix(radio)：Radio.Group 通过 `options` 渲染时，选项自身的 `onChange` 会在组级 `change` 之前正确触发（[#716](https://github.com/antdv-next/antdv-next/pull/716)）
* fix(anchor)：提供 `getCurrentAnchor` 时避免重复触发 `change`，同时保留函数内部响应式依赖的追踪（#58834）
* fix(menu)：内联菜单在鼠标悬停期间收起时不再闪现 Tooltip，移除收起过程中的图标抖动；修正 `SubMenuProps.title` 的冲突类型（#58865、#59018、[#759](https://github.com/antdv-next/antdv-next/pull/759)）
* fix(color-picker)：清空颜色后仍可继续拖动选择；触发器描述文本正确使用 `styles.description`，不再误用 `classes.description`（#58995）
* fix(float-button)：BackTop 的滚动进度圆环在按钮可见时保持显示（#58982）
* fix(notification, modal)：关闭按钮名称遵循 locale，静态 Notification API 会继承全局 locale；底部通知未配置偏移时恢复使用默认偏移量 `24px`，不再误用默认持续时间 `4.5`（#58957、[#756](https://github.com/antdv-next/antdv-next/pull/756)）
* fix(collapse, date-picker)：将折叠箭头与日期范围分隔符标记为装饰元素，避免屏幕阅读器重复朗读（[#741](https://github.com/antdv-next/antdv-next/pull/741)、[#740](https://github.com/antdv-next/antdv-next/pull/740)）
* fix(tree)：DirectoryTree 范围选择正确处理值为 `0` 的节点 key（[#757](https://github.com/antdv-next/antdv-next/pull/757)）
* fix(select)：修复自定义输入框在清除按钮悬停时的对齐问题（[#727](https://github.com/antdv-next/antdv-next/pull/727)）

**💄 样式 Styles**

* fix(listy)：增强虚拟滚动条轨道的 hover 反馈（#58964）

**📖 文档 Documentation**

* docs(listy)：新增拖拽排序演示；Select 新增多字段搜索演示（[#768](https://github.com/antdv-next/antdv-next/pull/768)）
* fix(docs)：修复远程按需加载 demo 后编辑内容被还原，以及不同 demo 的 TypeScript / JavaScript 切换状态互相影响的问题（[#765](https://github.com/antdv-next/antdv-next/pull/765)、[#766](https://github.com/antdv-next/antdv-next/pull/766)）
* docs：同步上游 API 表格与标题锚点，补充表单标签关联、Alert 可访问性、Transfer locale 默认值等说明；新增七夕主题彩蛋页

**🧰 工程与依赖 Infrastructure & Dependencies**

* chore(sync)：同步 ant-design **6.6.1** 及后续变更至 `e216c46b1e`
* chore(deps)：升级 `@v-c/select` 至 1.2.4、`@v-c/pagination` 至 1.1.1
* build：文档站的 `antd.css` 改为构建时生成，不再提交生成产物；更新 tsdown 外部依赖配置以适配新版 API

## V1.5.1

发布日期：2026-08-14

本次版本将 ant-design 上游同步推进到 **6.6.0**（`a5bbbf962d`，[#703](https://github.com/antdv-next/antdv-next/pull/703)、[#710](https://github.com/antdv-next/antdv-next/pull/710)）。两条主线：其一是 6.6.0 全量同步——约 20 个组件补齐 `nativeElement` ref、Tree `scrollTo` 自动展开、Table 展开行 `forceRender`、BackTop 滚动进度环、ConfigProvider 全局气泡延迟与输入类变体配置等；其二是 **Form 的一轮集中修复与增强**——修复规则解析与重复校验问题、补齐无障碍属性，并新增函数式校验消息：`message` 支持渲染函数，切换语言时已显示的错误提示会响应式更新且不重新触发校验。

**✨ 新功能 Features**

* feat：约 20 个组件补齐 `nativeElement` ref——Avatar.Group、Badge.Ribbon、Breadcrumb、Calendar、Card.Grid、Card.Meta、Carousel、Descriptions、Divider、Empty、FloatButton.Group、QRCode、Result、Skeleton、Space.Compact、Spin、Splitter、Transfer、Watermark，对应 ref 类型从入口导出（#58627~#58667）
* feat(form)：规则 `message` 支持渲染函数 `() => VueNode`，校验时原样保留、渲染错误时才调用，函数内读取的响应式状态（locale、i18n 等）变化时已显示的提示自动更新，且不重新执行校验器；Form 级与计算属性形式的 `rules` 同样适用（[#714](https://github.com/antdv-next/antdv-next/pull/714)）
* feat(tree)：`scrollTo` 支持 `autoExpand` 自动展开目标节点，新增 `Tree.useTree`，导出 `TreeInstance` / `UseTreeConfig`（#58841）
* feat(table)：展开行支持 `forceRender` 强制渲染（#58860）
* feat(float-button)：BackTop 新增 `showProgress`，以圆环展示滚动进度（#58894）
* feat(pagination)：新增 `components.sizeChanger`，可自定义页码切换器（#58831）
* feat(mentions)：支持 `popupRender` 自定义下拉内容（#58582）
* feat(input)：ConfigProvider 变体配置支持 `inputSearch` / `inputPassword` / `otp` 子组件，子组件优先读取自身配置（#58784）
* feat(tooltip, popover, popconfirm)：`mouseEnterDelay` / `mouseLeaveDelay` 支持通过 ConfigProvider 全局配置（#58892）
* feat(theme)：新增 `focusOutline` seed token 统一焦点轮廓，Input、Select、Rate、Splitter、Steps 均已接入；Alert 新增 `borderRadius` 组件 token（#58647、#58708、#57765）
* feat(image)：预览支持 `wheel` 控制鼠标滚轮缩放（`@v-c/image@1.1.0`，#58728）
* feat(border-beam)：新增 `count` 配置光束数量，多条光束均匀分布（#58691）
* feat(locale)：新增阿尔巴尼亚语 `sq_AL`；繁体中文用语修正，DatePicker 使用台湾周相关用语（#58618、#58947、#58951）

**🐞 问题修复 Fixes**

* fix(form)：`required` 与 `type` 并存的规则不再重复执行类型校验；FormItem 的 `required` 属性不再派生校验规则，仅用于必填标记展示，与 antd 行为对齐
* fix(form)：函数式规则以表单实例为入参解析，且每次校验时重新求值，规则可读取最新的外部状态
* fix(form)：表单控件补齐 `aria-required`，并通过 `aria-describedby` 关联帮助与错误信息，提升无障碍体验
* fix(table)：`columns` 来自 `ref()` / `reactive()` 时，显式放置的 `Table.EXPAND_COLUMN` 不再因响应式代理丢失标识而产生一列空的幽灵列（`@v-c/table@1.2.0`）
* fix(tree-select)：保留禁用子项的选中状态（`@v-c/tree-select@1.1.2`）
* fix(select)：清除按钮键盘可达（`@v-c/select@1.2.1`）
* fix(virtual-list)：`scrollTo({ key })` 以最新数据解析目标，数据更新后自动重试（`@v-c/virtual-list@1.1.1`）
* fix(carousel)：动态新增子项时保持当前页，不再重置回第一页（#58845）
* fix(drawer)：关闭按钮支持禁用（#58853）
* fix：语义化样式优先级修正——ConfigProvider 根 `style` 插入到上下文样式与组件样式之间，覆盖 Badge、Calendar、ColorPicker、DatePicker、Drawer、Dropdown、Modal 等 20+ 组件；顺带修复 Divider 将整个语义化样式对象误铺到根节点、Masonry 丢失组件级 `styles.root`、message Holder 合并顺序错误（#58550、#58564）
* fix(config-provider)：`inputSearch` 组件级配置此前未接入上下文、静默失效，现已修复
* fix(typography)：省略 Tooltip 恢复可交互，悬停浮层本身不再使其消失（#58661、#58722）
* fix(button)：对齐 loading 图标样式，移除多余的居中与块级声明（#58712）
* fix(types)：补充导出 `UploadRef`、`StatisticRef`、`SliderRef` 等缺失的类型（#58700、#58798）
* fix(site)：加固文档站的中国大陆访问检测

**💄 样式 Styles**

* fix(select, table, tree)：虚拟滚动条增加 `cursor: pointer` 与 hover 反馈（#58658、#58679）

**📖 文档 Documentation**

* docs：新增设计系统文档（[#707](https://github.com/antdv-next/antdv-next/pull/707)），更新快速上手
* feat(docs)：代码面板支持多文件 demo 页签
* docs：新增 Avatar `overflowInFinal`、Form 响应式校验信息、Tabs `more.popupRender` 等演示，补充 Image 预览 `wheel` 文档

**🧰 依赖更新 Dependencies**

* chore(sync)：同步 ant-design **6.6.0** 上游变更（[#703](https://github.com/antdv-next/antdv-next/pull/703)、[#710](https://github.com/antdv-next/antdv-next/pull/710)）
* chore(deps)：升级 `@v-c/virtual-list@1.1.1`、`@v-c/tree@1.2.0`、`@v-c/select@1.2.1`、`@v-c/tree-select@1.1.2`、`@v-c/table@1.2.0`、`@v-c/image@1.1.0`
* refactor：Button 延迟 loading、Slider 提示开关、Upload 进度展示与 Typography 复制反馈统一迁移至共享的 `useDelayState`（#58690）

## V1.5.0

发布日期：2026-08-07

本次版本将 ant-design 上游同步推进到 **6.5.4**（`5ade9944d6`），并新增实验性虚拟列表组件 **Listy**。Listy 面向长列表与分组列表场景，支持虚拟滚动、吸顶分组标题、语义化样式以及命令式滚动；BorderBeam 同时补齐动画时长、光束宽度和尺寸控制。本次还修复了 Layout Sider 自定义触发器、Segmented 受控值、Checkbox 非法选项以及 BackTop 减少动态效果等问题。

**✨ 新功能 Features**

* feat(listy)：新增实验性 Listy 组件，支持普通列表、虚拟滚动、分组与吸顶标题、无限加载场景、`classes` / `styles` 语义化定制，以及通过 `scrollTo` 滚动到指定位置、数据项或分组（[#670](https://github.com/antdv-next/antdv-next/pull/670)）
* feat(border-beam)：新增 `duration`、`lineWidth` 与 `size`，可分别控制动画时长、光束线宽和光束尺寸；补充自定义容器及对应参数演示

**🐞 问题修复 Fixes**

* fix(layout)：Layout Sider 的 `trigger` 同时支持属性与插槽；未传入时恢复默认触发器，显式传入 `null` 时可隐藏触发器
* fix(segmented)：受控模式下触发 `change` 后，若外部没有更新 `value`，选中项会继续保持为受控值，不再错误切换到用户点击项；底层升级至 `@v-c/segmented@1.0.4`
* fix(alert)：`closable` 传入对象时，即使未提供 `closeIcon` 也会正确启用关闭能力
* fix(checkbox)：Checkbox Group 会忽略 `null` / `undefined` 选项以及缺少有效 `value` 的选项，避免渲染无效复选框
* fix(float-button)：BackTop 在用户开启 `prefers-reduced-motion` 时立即回到顶部，不再播放滚动动画；公共 `scrollTo` 工具同时支持零时长滚动与取消未完成动画
* fix(app)：使用 CSS 变量且 `component={false}` 时，仅在根节点 class 或 style 确实会丢失的情况下显示警告（#58876）
* fix(border-beam)：宿主元素的 `getComputedStyle` 抛错时回落到默认边框信息，避免 BorderBeam 中断整棵组件树
* fix(types)：修正 DatePicker 语义化返回值与 Tour `actionsRender` 的类型声明，使其与实际组件级 API 保持一致

**📖 文档 Documentation**

* docs(listy)：新增中英文组件文档以及基础、虚拟滚动、分组、命令式滚动、复杂内容、无限加载和语义化样式演示
* perf(docs)：组件 demo 源码改为在展开代码面板时按需加载，避免浏览器在页面初始化时解析全部源码与高亮结果；开发环境继续支持 HMR，折叠与重复展开也会复用已加载内容

**🧰 依赖更新 Dependencies**

* chore(sync)：同步 ant-design **6.5.4** 上游变更
* chore(deps)：新增 `@v-c/listy@1.0.2`，升级 `@v-c/picker` 至 1.3.2（[#684](https://github.com/antdv-next/antdv-next/pull/684)）、`@v-c/segmented` 至 1.0.4、`@v-c/table` 至 1.1.9

## V1.4.6

发布日期：2026-08-03

本次版本将 ant-design 上游同步从 **6.5.1** 一路推进到 **6.5.3** 之后（`49c4a03cc9`），并升级了全部 12 个 `@v-c/*` 底层包（[#668](https://github.com/antdv-next/antdv-next/pull/668)、[#678](https://github.com/antdv-next/antdv-next/pull/678)、[#681](https://github.com/antdv-next/antdv-next/pull/681)）。

两条主线值得留意。其一是 **DatePicker 的 RangePicker 交互重构**——上游把「未确认的区间不应在失焦时提交」的修复放在了 `@rc-component/picker` 内部，我们相应地在 `@v-c/picker@1.3.0` 重写了整套交互状态机，本次随依赖升级落地。其二是**清除按钮由 `<span>` 改为 `<button>`** 带来的一系列连锁调整：浏览器默认按钮外观需要重置、键盘聚焦时需要可见并带焦点环、持有焦点的自定义 suffix 不能被隐藏。这部分 antd 尚未跟进（其 `rc-select` 仍是不可聚焦的 `<span>`），无障碍处理由本仓库先行补齐。

**🐞 问题修复 Fixes**

* fix(date-picker)：`showTime` 搭配 `allowEmpty` 时，失焦不再提交未确认的半个区间。修复源自 `@v-c/picker@1.3.0` 的 RangePicker 交互流程重构，每次交互先解析为唯一 action 再统一执行，事件来源不再各自提交或重置值（[#681](https://github.com/antdv-next/antdv-next/pull/681)，#58803）
* fix(slider)：`onFocus` / `onBlur` 不再重复触发。Vue 的 `cloneVNode` 会把 `on*` 合并成数组并逐个调用（React 的 `cloneElement` 是覆盖），叠加显式派发导致回调多次执行；同时 `@v-c/slider` 的 `Handle` 声明了 `onFocus` 却未声明 `onBlur`，两条路径并不对称（[#681](https://github.com/antdv-next/antdv-next/pull/681)，#58711）
* fix(table)：全选「所有数据」时不再选中其他分页上的禁用行。此前依赖只覆盖当前页的 `checkboxPropsMap`，跨页记录取不到 `disabled` 便被当作可选（[#681](https://github.com/antdv-next/antdv-next/pull/681)，#58843）
* fix(table)：`dataIndex` 在 columns 联合类型上恢复可访问（[#673](https://github.com/antdv-next/antdv-next/pull/673)）
* fix(transfer)：筛选状态下的「取消全选」不再误判。此前比较 key 数量，而筛选时只覆盖可见项，会把已全选读成未全选（[#681](https://github.com/antdv-next/antdv-next/pull/681)，#58844）
* fix(transfer)：保留自定义操作项的禁用状态（[#668](https://github.com/antdv-next/antdv-next/pull/668)，#58718）
* fix(input)：`Input.OTP` 的 `mask` 为字符串时不再直接渲染原值——遮罩层此前形同虚设；同时用户显式传入的 `type` 优先于 `mask` 推导值（[#681](https://github.com/antdv-next/antdv-next/pull/681)，#58805、#58835）
* fix(input)：触屏设备上隐藏 `Input.TextArea` 的缩放手柄（[#681](https://github.com/antdv-next/antdv-next/pull/681)，#58812）
* fix(select)：自定义主题色下，suffix 图标与已选内容不再与清除图标重叠（[#681](https://github.com/antdv-next/antdv-next/pull/681)，#58581）
* fix(select)：清除按钮键盘可达——聚焦时可见并带焦点环，且持有焦点的自定义 suffix 不会被隐藏。清除区域现为可聚焦的 `<button>`，而 `pointer-events: none` 并不会将其移出 Tab 序列（[#681](https://github.com/antdv-next/antdv-next/pull/681)）
* fix(auto-complete)：禁用态文字颜色现在能作用到输入框——需设置 CSS 变量而非 `color`，否则到不了自定义 input（[#681](https://github.com/antdv-next/antdv-next/pull/681)，#58838）
* fix(spin)：嵌套场景下独立 `Spin` 不再被外层的居中定位样式影响（[#681](https://github.com/antdv-next/antdv-next/pull/681)，#58801）
* fix(typography)：可编辑 textarea 的字号与所编辑内容保持一致（[#681](https://github.com/antdv-next/antdv-next/pull/681)，#58551）
* fix(upload)：默认下载改用 `noopener` 打开，新标签页无法再访问 opener 页面（[#681](https://github.com/antdv-next/antdv-next/pull/681)，#58817）

**💄 样式 Styles**

* fix(date-picker, select)：重置清除按钮的浏览器默认外观。该区域已改为 `<button>`，若不重置会露出灰底、边框、内边距与自带字体（[#681](https://github.com/antdv-next/antdv-next/pull/681)，#58403）
* fix：Tabs、Segmented、Breadcrumb、Collapse、Tag 中来自第三方图标库的裸 `<svg>` 现在与文字垂直居中对齐。`<svg>` 没有自身基线，会按下外边距边缘对齐而浮在文字上方；`display: inline-block` 另可在 `svg { display: block }` 这类 reset（如 Tailwind Preflight）下保持对齐（[#681](https://github.com/antdv-next/antdv-next/pull/681)，#58847、#58862、#58868、#58869、#58870；Tag 见 [#668](https://github.com/antdv-next/antdv-next/pull/668)，#58723）
* fix(style)：`theme.zeroRuntime` 或启用 CSS layers 时，补全 Icon 的基础样式（[#678](https://github.com/antdv-next/antdv-next/pull/678)，#58763）
* fix(style)：Button、ColorPicker、Select、Space 的边框改为遵循 `lineType` token（[#668](https://github.com/antdv-next/antdv-next/pull/668)，#58755）
* fix(tree)：`showLine` 下遵循 `margin-inline-start` 设计 token（[#668](https://github.com/antdv-next/antdv-next/pull/668)，#58745）
* fix(table)：自定义内容内的嵌套表格保留顶部边框（[#668](https://github.com/antdv-next/antdv-next/pull/668)，#58746）

**📖 文档 Documentation**

* docs(faq)：说明 in-DOM 模板的标签小写化会导致 CDN 场景下 camelCase 插槽失效（[#671](https://github.com/antdv-next/antdv-next/pull/671)）
* feat(docs)：补充 Upload 演示
* docs：新增 Collapse 面板图标演示，通过 `labelRender` 插槽渲染，并覆盖第三方裸 `<svg>` 图标（[#681](https://github.com/antdv-next/antdv-next/pull/681)）
* docs：修正英文站的介绍页与发布博客链接

**🧰 工程 Infrastructure**

* chore：升级全部 12 个 `@v-c/*` 依赖——util 1.1.0、trigger 1.1.0、tooltip 1.1.0、menu 1.3.0、dropdown 1.0.5、select 1.2.0、tabs 1.3.0、mentions 1.2.0、input-number 1.0.7、tree 1.1.3、pagination 1.1.0、picker 1.3.0（[#681](https://github.com/antdv-next/antdv-next/pull/681)）
* test：快照统一在 UTC+8 时区下生成。此前部分快照混入了生成机器的时区，在其他时区会误报失败（[#681](https://github.com/antdv-next/antdv-next/pull/681)）

## V1.4.5

发布日期：2026-07-21

紧急修复 1.4.4 发布的浏览器（CDN）产物。UMD/ESM 构建引用了浏览器中并不存在的 `process.env.NODE_ENV`，导致从 unpkg/jsdelivr 加载 `dist/antd.js` 抛出 `ReferenceError: process is not defined`，整包无法加载。修复该问题后又暴露出第二个问题：`app.use(window.antd)` 完全没有注册任何组件——因为带 `install` 的插件在全局对象上多嵌套了一层。

**🐞 问题修复 Fixes**

* fix(build)：在面向浏览器的产物（`antd.js`、`antd.esm.js`、`antd-with-locales.js`、`antd-with-locales.esm.js`）中替换 `process.env.NODE_ENV`，不再引用缺失的 `process` 全局。打包器入口（`dist/index.js`）保持不动，让 tree-shaking 消费方自行决定 dev/prod 分支（[#667](https://github.com/antdv-next/antdv-next/pull/667)，修复 [#666](https://github.com/antdv-next/antdv-next/issues/666)）
* fix(build)：将 `install` / `setPrefix` 提为命名导出，使 UMD/ESM 全局（`window.antd`）在顶层直接携带 `install`；`app.use(window.antd)` 现在可直接注册全部组件，无需再取 `window.antd.default`（[#667](https://github.com/antdv-next/antdv-next/pull/667)）

**🧰 工程 Infrastructure**

* build：新增构建后校验，若任一浏览器产物出现未守卫的 `process` 全局引用则构建失败，防止该回归再次发布（[#667](https://github.com/antdv-next/antdv-next/pull/667)）

## V1.4.4

发布日期：2026-07-20

本次版本将 ant-design 上游同步从 **6.5.1** 继续推进到 `78c3d84619`（[#658](https://github.com/antdv-next/antdv-next/pull/658)、[#664](https://github.com/antdv-next/antdv-next/pull/664)）。主线是修复一批**已声明、已写进文档、但实际从未接通的 API**：Form 的 `getFieldInstance` 恒返回 `undefined`、Timeline 的三个 render 属性被完全忽略、Tree 的 `rootStyle` 被静默丢弃。同时将样式与 token 构建脚本改为直接读取组件源码，不再依赖打包产物。

**🐞 问题修复 Fixes**

* fix(form)：`getFieldInstance(name)` 现在返回渲染出的控件实例，而不再恒为 `undefined`。注册键不再经过 `getFieldId`，因此 Form 是否声明 `name` 都不影响查找；`focusField` 也改为优先调用控件自身的 `focus()`，再回落到 DOM 节点（[#665](https://github.com/antdv-next/antdv-next/pull/665)，修复 [#663](https://github.com/antdv-next/antdv-next/issues/663)）
* fix(timeline)：接通 `dotRender` / `labelRender` / `contentRender` 属性与插槽——三者此前已声明并写入文档，但 `useItems` 完全忽略，且会透传进 Steps。插槽返回值现在会做规范化处理，条件插槽渲染为空时可正确回落到 item 的 `icon` / `title` / `content`（[#656](https://github.com/antdv-next/antdv-next/pull/656)，修复 [#653](https://github.com/antdv-next/antdv-next/issues/653)）
* fix(tabs)：`labelRender` / `contentRender` 的 item 类型改为从 `items` 推断，不再硬编码为 `TabItem`；`InstanceType<typeof Tabs>` 保留暴露的 `TabsRef`（[#661](https://github.com/antdv-next/antdv-next/pull/661)，修复 [#660](https://github.com/antdv-next/antdv-next/issues/660)）
* fix(tree)：恢复 `rootStyle` 兼容——该属性虽从底层 props 继承，但会被语义化根样式静默覆盖，实际不生效。现已恢复可用，并标记为废弃，建议改用 `styles.root`（#58709）
* fix(input)：Search 自定义 `enterButton` 的 `disabled` 现在与表单上下文同步，且不再覆盖用户在自定义 Button 上传入的 `loading`（#58726）
* fix(grid)：支持 `flex` 取值为 0——`:flex="0"` 与响应式 `:xs="{ flex: 0 }"` 此前被真值判断丢弃（#58719）
* fix(tag)：关闭链接形态的标签不再触发页面跳转（#58720）
* fix(splitter)：修正基于百分比的 ARIA 取值范围（#58702）
* fix(style)：Typography、Tree、Collapse、Layout 改用 `lineWidth` / `lineType` 边框 token，不再硬编码 `1px solid`；默认主题下产出的 CSS 完全一致，仅在自定义这两个 token 时才产生差异（#58740、#58741、#58742、#58743）
* fix(segmented, radio)：移除上游从未有过的下游自有 `prefers-reduced-motion` 样式，与 React 源码保持一致（[#654](https://github.com/antdv-next/antdv-next/pull/654)）
* fix(wave)：`attachListener` 的 watch 回调不再访问全局 `window`——该回调走 Vue 异步调度，可能在运行环境销毁后才触发（[#662](https://github.com/antdv-next/antdv-next/pull/662)）

**📖 文档 Docs**

* docs(timeline)：新增 `dotRender` demo（[#656](https://github.com/antdv-next/antdv-next/pull/656)）
* docs(input-number)：新增反馈图标 suffix 的 Debug demo（#58703）
* docs(anchor)：修正 `offsetTop` 的默认值（#58710）
* docs(select)：远程搜索用户 demo 保留已输入的搜索文本（#58736）
* docs(table)：修正英文文档的 API 链接（[#657](https://github.com/antdv-next/antdv-next/pull/657)）

**🧰 工程 Infrastructure**

* refactor(build)：`build:style` 与 `build:token-statistic` 改为通过 vite SSR runner 加载组件源码，不再 import `dist/components.js`，避免陈旧的构建产物产出过时的 CSS 或 token 统计；两者产物均已验证与原基于 dist 的结果完全一致（[#654](https://github.com/antdv-next/antdv-next/pull/654)）

## V1.4.3

发布日期：2026-07-15

紧急修复 1.4.2 同步上游 [ant-design#58685](https://github.com/ant-design/ant-design/pull/58685) 时引入的样式回归：`genNoMotionStyle` 展开为 `&::before / &::after` 后，6 处本身位于伪元素选择器内部的调用点会生成 `.ant-border-beam::before::before` 这类非法双伪元素选择器——浏览器会静默丢弃这些规则（`prefers-reduced-motion` 在这些位置实际失效），基于 lightningcss 的静态 CSS 压缩则会直接构建失败。

**🐞 问题修复 Fixes**

* fix(style)：新增平铺变体 `genNoMotionRawStyle`，替换 Switch / Segmented / Radio / Checkbox / BorderBeam 中位于伪元素内部的 6 处调用，消除非法 `::before::before` 选择器，`prefers-reduced-motion` 在相应位置恢复生效（[#651](https://github.com/antdv-next/antdv-next/pull/651)）

**🧰 工程 Infrastructure**

* ci：GitHub Actions 的 node 版本升级至 24
* chore：重新生成静态样式产物

## V1.4.2

发布日期：2026-07-14

本次版本将 ant-design 上游同步推进到 **6.5.1**（[#644](https://github.com/antdv-next/antdv-next/pull/644)、[#647](https://github.com/antdv-next/antdv-next/pull/647)、[#650](https://github.com/antdv-next/antdv-next/pull/650)），重点完善 **TypeScript 类型基建**（泛型组件构造器导出、`h()` 场景类型推断），并修复 Switch 标签居中与裸属性解析、AutoComplete filled 背景叠加、Modal 惰性渲染等一批组件问题；同步升级 `@v-c/table` 1.1.8、`@v-c/util` 1.0.21 等依赖。

**✨ 新功能 Features**

* feat(types)：Transfer / Cascader / TreeSelect / Segmented 导出泛型构造器类型，`h()` 与 TSX 下可获得完整泛型推断
* feat(ecosystem)：Awesome 页面新增 antdv-next-tiptap 富文本编辑器

**🐞 问题修复 Fixes**

* fix(switch)：标签内容改为 flex 居中，修复图标类内容按文字基线对齐导致的向上偏移（#58672）
* fix(switch, checkbox)：模板中裸写 `checked` / `default-checked` 现在正确解析为 `true`（原会解析为空字符串导致不选中）
* fix(input)：修复 Search 按钮获得焦点时 focus 轮廓被相邻元素遮挡（#58615）
* fix(auto-complete)：修复 filled 形态下自定义输入组件背景色叠加两层（#58669）
* fix(motion)：`prefers-reduced-motion` 下同时禁用 `::before` / `::after` 伪元素的过渡与动画（#58685）
* fix(modal)：loading 期间默认插槽保持惰性渲染；Modal 方法调用的 `styles.body` 正确应用到 content
* fix(pagination)：修复 Form.Item 中页码尺寸切换器宽度异常
* fix(button)：修复 Card extra 中按钮图标对齐
* fix(descriptions)：恢复 shrink-to-fit 容器下的视图宽度
* fix(date-picker)：`nativeElement` 暴露为元素本身而非函数
* fix(config-provider)：组件级配置的 `classes` / `styles` 不再被静默推断为 `any`（[#642](https://github.com/antdv-next/antdv-next/pull/642)）；开启 cssinjs layer 时强制 `zeroRuntime`
* fix(locale)：补齐多语言包缺失字段
* fix(types)：修复 `h()` 用法下回调参数上下文类型丢失、`h(Table, props)` 无法解析等类型问题，清理组件源码遗留类型错误
* fix(deps)：升级 `@v-c/util` 1.0.21，修复 vue 3.5.39 下 Space.Compact 中 Select 弹层首开错位
* build：外置 `@vueuse/core`，消除 rolldown 构建告警

**📖 文档 Docs**

* docs(layout)：新增「折叠覆盖布局」demo（#58566）
* docs(grid)：补充 Col `flex` 数字与字符串取值的语义差异（#58624）
* docs(border-beam)：新增「鼠标悬浮时显示」demo（#58683）
* docs(auto-complete)：新增 filled 形态自定义输入 Debug demo（#58669）
* docs(table)：新增自适应高度 demo、性能排查 FAQ（Vue DevTools）、`change` 事件类型示例等
* docs(notification)：新增固定宽度用法 FAQ
* docs(site)：图标搜索新增「全部」筛选；主题预览新增 Serene / Dashboard；组件总览卡片 hover 效果对齐 ant-design

**🧰 依赖更新 Dependencies**

* chore(deps)：升级 `@v-c/table` ^1.1.8、`@v-c/virtual-list` ^1.1.0、`@v-c/mentions` ^1.1.2、`@v-c/util` ^1.0.21、`@antdv-next/happy-work-theme` 1.0.1

## V1.4.1

发布日期：2026-07-02

本次版本重点修复 **vue 3.5.39 兼容性问题**（[vuejs/core#14985](https://github.com/vuejs/core/pull/14985) 改变了函数 ref 的调用时机）：修复浮层组件（Tooltip/Popover/Popconfirm/Dropdown）首次打开定位异常与首帧动画丢失、message/notification 通知叠加、Masonry 布局错乱等问题；同时为组件文档页新增「组件元信息」块，并完善图标总览。

**🐞 问题修复 Fixes**

* fix：修复 vue 3.5.39 生产构建下**浮层组件首次打开定位异常/首帧动画丢失**（Tooltip / Popover / Popconfirm / Dropdown）—— 底层升级 `@v-c/trigger` 1.0.18（#623）
* fix：修复 vue 3.5.39 下 **message / notification 通知相互叠加**（首帧高度测量失败）—— 底层升级 `@v-c/notification` 2.0.2（#623）
* fix(masonry)：修复 vue 3.5.39 下 Masonry item 高度测量失败导致的布局错乱，改用 `createElementRef`（#623）
* fix(deps)：将 `@v-c/notification` 加入 overrides，消除 lock 中残留的旧版本

**📖 文档 Docs**

* docs：组件文档页新增「组件元信息」块（使用 / 反馈 / 文档 / 版本），对齐 ant-design
* docs(icon)：将新增的 AI / 品牌图标归入品牌分类、标记「1.4.0 新增」并置顶展示

**🧪 测试 Tests**

* test(drawer)：新增 Drawer 内 Watermark 继承的回归测试（vue 3.5.39）

**🧰 依赖更新 Dependencies**

* chore(deps)：升级 vue 至 `^3.5.39`；`@v-c/trigger` 1.0.18、`@v-c/notification` 2.0.2、`@v-c/util` 1.0.20 及相关工具链依赖

## V1.4.0

发布日期：2026-06-30

本次版本将 ant-design 上游同步推进到 **6.5.0**，带来一批新特性与语义化能力：**Modal `scrollLock`**、**Dropdown 左右方向 placement**、**Steps `maxCount` 折叠**、**Slider 分别禁用（Range 模式 `boolean[]`）**、**DatePicker/RangePicker `clear` 事件**、**Watermark 多行字体**、**Layout Sider 语义化 `classes`/`styles`**、**Tabs `body` 语义结构** 等；并统一了 **root 语义样式优先级**（横跨 30+ 组件）。同时同步多项上游修复，升级 `@v-c` 链路（picker 1.2.0 / select 1.1.3 / tabs 1.2.1）。

**✨ 新功能 Features**

* feat：同步 ant-design 上游变更（6.4.5 → 6.5.0）—— [#621](https://github.com/antdv-next/antdv-next/pull/621)
* feat(modal)：新增 `scrollLock` 控制打开时是否锁定 body 滚动（#58256）
* feat(dropdown)：支持 `left`/`right` 等左右方向弹出位置（#58437）
* feat(steps)：新增 `maxCount` 密集步骤折叠模式（#57987）
* feat(slider)：Range 模式支持通过 `boolean[]` 单独禁用某个滑块（#57982）
* feat(date-picker)：点击清除按钮时触发 `clear` 事件（#58403）
* feat(watermark)：`content` 支持为多行水印逐行配置字体样式（#57886）
* feat(layout)：Sider 支持语义化 `classes`/`styles`（`root`/`body`）（#57938）
* feat(tabs)：同步 `body`/`content` 语义 DOM 重命名与 `body` 语义（#58521）
* feat(collapse)：支持 header/content 的尺寸内边距 token（#58436）
* feat(badge)：`title` 设为 `null`/`false` 可移除原生 title（#58209）
* feat(input)：Password 可见性切换按钮支持 `tabIndex`（#58458）
* feat(config-provider)：支持 Form 的 `labelWrap` 配置（#58035）
* feat(config-provider)：将 `theme.zeroRuntime` 透传至图标上下文（#58517）
* feat：统一 root 语义样式优先级（30+ 组件）（#58474）

**🐞 问题修复 Fixes**

* fix(form)：恢复 `Form.Item` `help={false}` 的行为（#58558）
* fix(table)：响应式列也遵循 `defaultSortOrder`（#58008）
* fix(table)：bordered 模式保留 sticky 表头顶边框、去除右固定列多余竖线（#58451 #58516）
* fix(table)：`getCheckboxProps` 支持透传 aria 属性（#58275）
* fix(input,select)：为无边框输入框补充 focus 描边（#58250）
* fix(input)：对齐 Search 按钮高度与 compact small 控件高度（#58411 #58525）
* fix(select)：修正单选 open 态 labelRender dimming；不创建 disabled 标签；数值化弹层宽度（#58288 #58518 #58511）
* fix(float-button)：禁用的 `FloatButton.Group` 不再展开 hover 菜单（#58513）
* fix(alert)：修正带 description 时图标垂直对齐的 CSS 优先级（#57915）
* fix(upload)：默认文件/图片图标由 TwoTone 改为 Outlined，对齐上游（#58497）
* fix(config-provider)：补齐 collapse/otp/anchor/splitter 的组件级配置透传
* fix(layout)：Sider 语义回调接收生效的 collapsed 状态
* fix(watermark)：空内容时保持默认 120×64 尺寸，避免 0×0 绘制异常
* fix(locale)：修正 ja-JP Typography 展开/折叠文案（#58563）

**🧪 测试 Tests**

* test(menu)：覆盖 click/select/deselect 回调中的 `itemData`（#58197）
* test：为 root 语义样式优先级新增跨组件测试

**🧰 依赖更新 Dependencies**

* chore(deps)：升级 `@antdv-next/icons` 至 1.1.1（新增图标 + 支持 `zeroRuntime` 跳过运行时样式注入）
* chore(deps)：升级 `@v-c` 链路 —— picker 1.2.0 / select 1.1.3 / tabs 1.2.1

## V1.3.7

发布日期：2026-06-25

本次版本将 ant-design 上游同步推进到 **6.4.5**，并补齐 #58234 / #58214 / #58314 / #58371 / #58339 等遗漏修复；同时让 **Tabs 面板懒挂载**、修复 **Pagination 部分场景未触发更新事件**、**Table 合并 aria 属性时覆盖消费方 `components.header.table`** 等问题，升级 `@v-c` 链路（table 1.1.6 单元格 memo、virtual-list 1.0.9 高度性能）以提升性能。

**🐞 问题修复 Fixes**

* fix：同步 ant-design 上游变更（6.4.4 → 6.4.5）—— [#613](https://github.com/antdv-next/antdv-next/pull/613)
* fix(tabs)：通过 `@v-c/tabs` 1.1.1 懒挂载面板 —— [#612](https://github.com/antdv-next/antdv-next/pull/612)
* fix(pagination)：修复部分场景未触发更新事件
* fix(table)：合并 aria 属性时保留消费方传入的 `components.header.table`
* fix：同步 ant-design 上游修复（#58234 #58214 #58314 #58371 #58339）
* docs(locale)：补齐缺失的 nb_NO（挪威语）文案（#58439）

**🔧 类型优化 Types**

* refactor(table)：为 HeaderTable 补充类型契约

**🧪 测试 Tests**

* test：减少 demo 与测试中的冗余弃用告警
* test：更新快照

**🧰 依赖更新 Dependencies**

* chore(deps)：升级 `@v-c` 链路 —— table 1.1.6（单元格 memo）+ virtual-list 1.0.9（高度性能）—— [#609](https://github.com/antdv-next/antdv-next/pull/609)
* chore：升级依赖

## V1.3.6

发布日期：2026-06-18

本次版本主要修复 **Segmented 无图标选项仍渲染空图标节点**、**Dropdown 未透传 `menu` 的 `classes` / `styles` / `rootClass`**、**Input 重复 `class` 属性** 等问题，并将 Form 表单级 `rules` 类型放宽为递归 `RulesMap`，同时优化 DirectoryTree 类型与升级依赖。

**🐞 问题修复 Fixes**

* fix(segmented)：无 `icon` 的选项不再渲染空的 `.ant-segmented-item-icon` 节点，与 React ant-design 对齐（#600）—— [#601](https://github.com/antdv-next/antdv-next/pull/601)
* fix(dropdown)：将 `menu` 的 `classes` / `styles` / `rootClass` 透传到弹层 Menu，不再被显式语义类名覆盖（#599）—— [#601](https://github.com/antdv-next/antdv-next/pull/601)
* fix(input)：修复重复的 `class` 属性

**🔧 类型优化 Types**

* refactor(form)：将表单级 `rules` 类型放宽为递归 `RulesMap`，支持嵌套（`{ user: { email: [...] } }`）与索引（`{ list: { 0: [...] } }`）配置无需断言通过类型检查 —— [#601](https://github.com/antdv-next/antdv-next/pull/601)
* perf(tree)：优化 DirectoryTree 类型

**🧪 测试 Tests**

* test：更新 Space 与 Transfer 快照

**🧰 依赖更新 Dependencies**

* chore：升级依赖

## V1.3.5

发布日期：2026-06-13

本次版本修复 **Form.Item 在每次聚焦/失焦时以全新 meta 对象触发无变更更新导致子节点重渲染** 的问题 —— 配合内联对象属性（如 `:show-time`）会重置 DatePicker 面板内的草稿选择，使 a-form-item 内无法点击「确定」确认；同时升级 `@v-c/picker` 配套修复。

**🐞 问题修复 Fixes**

* fix(form)：跳过无变更的 meta 更新，避免重渲染 FormItem 子节点（修复 a-form-item 内 DatePicker 面板草稿选择被重置）—— [#597](https://github.com/antdv-next/antdv-next/pull/597)

**🧰 依赖更新 Dependencies**

* chore(deps)：升级 `@v-c/picker` 至 ^1.1.3，配套修复父级重渲染传入等价新属性时草稿选择被重置的问题（antdv-next #597）
* chore：更新文档站 css

## V1.3.4

发布日期：2026-06-12

本次版本将 ant-design 上游同步推进到 **6.4.4（`b32376a31b`）** —— 补齐 6.4.4 的全部遗漏修复与配套测试，并 **为全部组件 API 文档新增「全局配置」列**、简化 ConfigProvider 组件配置章节；同时新增 **Form `useForm` / `useFormInstance`** hooks，修复 **弹层在 transform 父级下定位偏移**、**Select 下拉打开瞬间回车误选** 等问题，并将 `@v-c/*` 依赖升级到已发版的同步版本。

**✨ 新功能 Features**

* feat(form)：新增 `useForm` / `useFormInstance` hooks，并将 `validateFields` 选项对齐 rc-field-form —— [#586](https://github.com/antdv-next/antdv-next/pull/586)

**🐞 问题修复 Fixes**

* fix(trigger)：修复父级存在 transform 时弹层位置偏移，并升级 `@v-c` 依赖（dialog@1.2.0 / menu@1.2.0 / pagination@1.0.1 / picker@1.1.2 / select@1.1.1 / table@1.1.4），其中 select@1.1.1 修复了下拉打开瞬间回车误选第一项的问题（#594）—— [#595](https://github.com/antdv-next/antdv-next/pull/595)
* fix(slider)：防止 Safari 中拖动滑块时选中相邻文本（antd #58024）—— [#596](https://github.com/antdv-next/antdv-next/pull/596)
* fix(splitter)：键盘聚焦折叠按钮时展示折叠条，并补充键盘折叠交互（antd #58060）—— [#596](https://github.com/antdv-next/antdv-next/pull/596)
* fix(upload)：支持消费 ConfigProvider 全局 `progress` 配置，未配置时保持默认进度条样式（antd #58126）—— [#596](https://github.com/antdv-next/antdv-next/pull/596)
* fix(notification)：`title` 为空时不再渲染标题节点，避免关闭按钮与描述内容重叠（antd #58096）—— [#596](https://github.com/antdv-next/antdv-next/pull/596)
* fix(collapse)：对齐 antd v6，使 `expandIconPlacement` 正确生效 —— [#592](https://github.com/antdv-next/antdv-next/pull/592)
* fix(modal)：升级 `@v-c/dialog` 至 1.1.1，修复 `forceRender` 不生效 —— [#582](https://github.com/antdv-next/antdv-next/pull/582)
* fix(descriptions)：修复非 bordered 模式下 label 样式未生效 —— [#580](https://github.com/antdv-next/antdv-next/pull/580)
* fix(popconfirm)：修复 `confirm` 属性值不渲染的问题 —— [#577](https://github.com/antdv-next/antdv-next/pull/577)
* fix(menu)：升级 `@v-c/menu` 至 1.1.3，修复大菜单切换卡顿并补充回归测试 —— [#587](https://github.com/antdv-next/antdv-next/pull/587) / [#589](https://github.com/antdv-next/antdv-next/pull/589)
* fix(menu)：修复折叠时图标动画跳动（antd #58271）
* fix(radio)：修复 Radio.Group button 形态在垂直布局下圆角与相邻边框展示异常（antd #58317）
* fix(tour)：修复主色模式下 hover 上一步按钮时文字可读性（antd #58311）
* fix(auto-complete)：收紧 `showSearch` 类型，防止不支持的 Select 属性泄漏（antd #58104）
* fix(popover, popconfirm)：`title` 或 `content` 为数字 `0` 时保持渲染（antd #58296）
* fix(icon)：存在多个 `iconPrefixCls` 时保持图标旋转动画（antd #58253）
* fix(locale)：`en_GB` 文案对齐 `en_US`（antd #58224）
* fix(calendar)：对齐 lunar demo 选中与面板月份颜色，并修复年份选择
* fix(docs)：生产环境隐藏 debug demo 锚点

**💄 样式 Styles**

* style：加深 `boxShadowTertiary` 阴影，提升浅色背景下的可见度，影响 Card / Tour / Segmented（antd #58205）

**🧪 测试 Tests**

* test：补齐 Descriptions 响应式 `column` 级联、ColorPicker / Tag 键盘可访问性、Transfer 根节点属性透传的上游配套测试（antd #58058 / #58040 / #58067 / #58166）—— [#596](https://github.com/antdv-next/antdv-next/pull/596)
* test(tree-select)：焦点测试对齐 `focusin` 事件语义 —— [#595](https://github.com/antdv-next/antdv-next/pull/595)

**📝 文档更新 Documentation**

* docs：为全部组件 API 表新增「全局配置」列，标记可由 ConfigProvider 组件配置设置的属性，并将 ConfigProvider 组件配置章节简化为列表（antd #58265 / #58290 / #58278）—— [#596](https://github.com/antdv-next/antdv-next/pull/596)
* docs(form)：`global-state` demo 演示嵌套路径字段在外部状态中的处理（antd #58327）—— [#596](https://github.com/antdv-next/antdv-next/pull/596)
* docs(date-picker)：basic demo 改用 Flex 布局（antd #58320）—— [#596](https://github.com/antdv-next/antdv-next/pull/596)
* docs(progress)：修正 `steps` 描述语法（antd #58325）—— [#596](https://github.com/antdv-next/antdv-next/pull/596)
* docs：同步上游文档与 demo 更新，并优化文档站翻页导航样式

## V1.3.3

发布日期：2026-06-03

本次版本主要 **将 ant-design 6.4.3 → 8b5c356f 的 fix/feat 批量同步到主包** —— Tooltip / Popover 箭头 drop-shadow、Checkbox / Modal / Result / Popconfirm / Select / DatePicker / Empty 样式、Transfer / Tree / Table / Descriptions / Tabs 行为以及多语言补充，**将 `@v-c/*` 依赖升级到已发版的同步版本**，修复 **Menu `itemData` 泄漏到 DOM** 的问题，并为文档站新增 **debug demo 机制**（开发可见、生产隐藏）。

**✨ 新功能 Features**

* feat(docs)：生产构建中隐藏 debug demo，并为 debug demo 增加紫色边框 —— [#568](https://github.com/antdv-next/antdv-next/pull/568)

**🐞 问题修复 Fixes**

* fix(tooltip, popover)：箭头改用 drop-shadow，避免与容器阴影叠加（antd #57988）—— [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(checkbox)：避免触屏设备上残留的 hover 边框样式（antd #58085）—— [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(modal)：修复 `confirmLoading` 为 true 时页脚按钮对齐（antd #58120）—— [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(result, popconfirm)：修正状态图标颜色继承（antd #58157）—— [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(select)：保持选中项 active 主题色，并避免禁用自定义输入背景叠加（antd #58069 / #58114）—— [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(date-picker, time-picker)：让清除按钮支持键盘可访问性（antd #58132）—— [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(empty)：使用 design token 设置 SVG 颜色以支持暗色模式（antd #58152）—— [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(tree)：`DirectoryTree` 的 `defaultExpandParent` 默认值改为 `true`（antd #58068）—— [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(table)：为筛选下拉容器添加 `presentation` role（antd #58164）—— [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(descriptions)：避免在 `max-content` 容器内宽度被撑大（antd #58203）—— [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(tabs)：修正 more 下拉菜单位置翻转时的动画方向（antd #58202）—— [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(form)：将 `help={false}` 视为无 help（antd #58160）—— [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(menu)：避免将 `itemData` 属性泄漏到 DOM 元素 —— [#568](https://github.com/antdv-next/antdv-next/pull/568)
* fix(locale)：为 `km_KH` 补充 Tour 翻译，为 `pt_BR` 补充 QRCode / ColorPicker 翻译（antd #58140 / #58188）—— [#568](https://github.com/antdv-next/antdv-next/pull/568)

**⚡ 性能优化 Performance**

* perf(transfer)：合并 enabled key 的遍历（antd #58168）—— [#568](https://github.com/antdv-next/antdv-next/pull/568)

**📝 文档更新 Documentation**

* docs：注册已有的 debug demo，并同步 Table / AutoComplete 示例（antd #58134 / #58114）—— [#568](https://github.com/antdv-next/antdv-next/pull/568)
* docs(rate)：从 API 表中移除原生 `className` / `style` 行（antd #58196）—— [#568](https://github.com/antdv-next/antdv-next/pull/568)
* docs：对齐 `CLAUDE.md` 与 `AGENTS.md`，保持仓库指引一致 —— [#567](https://github.com/antdv-next/antdv-next/pull/567)

**🛠 重构与维护 Refactor & Maintenance**

* build(deps)：将 `@v-c` trigger / menu / virtual-list 升级到已发版的同步版本 —— [#568](https://github.com/antdv-next/antdv-next/pull/568)

**🧪 测试 Tests**

* test(radio)：覆盖非受控 checked 状态（antd #57917）—— [#568](https://github.com/antdv-next/antdv-next/pull/568)

**完整变更日志**：[antdv-next@1.3.2...antdv-next@1.3.3](https://github.com/antdv-next/antdv-next/compare/antdv-next@1.3.2...antdv-next@1.3.3)

## V1.3.2

发布日期：2026-06-03

本次补丁版本主要 **修复一批组件问题（TimePicker / DatePicker / Pagination / Switch / Tour / Upload / Modal），同步 ant-design master 的无障碍与响应式修复**，并更新 `@v-c/table` 依赖。

**🐞 问题修复 Fixes**

* fix(time-picker)：清除值时出现的控制台报错 —— [#562](https://github.com/antdv-next/antdv-next/pull/562)
* fix(date-picker)：传入的 `inputReadonly` 属性不生效 —— [#561](https://github.com/antdv-next/antdv-next/pull/561)
* fix(pagination)：部分场景下文字换行溢出 —— [#557](https://github.com/antdv-next/antdv-next/pull/557)
* fix(switch)：从 Switch 组件派发 `click` 事件 —— [#556](https://github.com/antdv-next/antdv-next/pull/556)
* fix(tour)：从按钮 props 透传中排除 `children`，避免 Vue DOM 告警 —— [#555](https://github.com/antdv-next/antdv-next/pull/555)
* fix(upload)：`UploadDragger` 的部分插槽未正确透传 —— [#553](https://github.com/antdv-next/antdv-next/pull/553)
* fix：同步 ant-design master 的无障碍与响应式修复 —— [#549](https://github.com/antdv-next/antdv-next/pull/549)
* fix(modal)：支持全局 config 多语言 —— [#546](https://github.com/antdv-next/antdv-next/pull/546)

**📝 文档更新 Documentation**

* docs(image)：补充 `focusTrap` —— [#565](https://github.com/antdv-next/antdv-next/pull/565)
* docs(carousel)：移除缺失的组件 token 示例 —— [#564](https://github.com/antdv-next/antdv-next/pull/564)
* docs(tabs)：将 `children` 替换为 `content` —— [#559](https://github.com/antdv-next/antdv-next/pull/559)
* docs(readme)：完善贡献步骤 —— [#551](https://github.com/antdv-next/antdv-next/pull/551)

**🛠 重构与维护 Refactor & Maintenance**

* chore(deps)：将 `@v-c/table` 更新到 1.1.3 —— [#550](https://github.com/antdv-next/antdv-next/pull/550)
* chore(deps)：将 `@v-c/table` 更新到 1.1.2 —— [#548](https://github.com/antdv-next/antdv-next/pull/548)

**完整变更日志**：[antdv-next@1.3.1...antdv-next@1.3.2](https://github.com/antdv-next/antdv-next/compare/antdv-next@1.3.1...antdv-next@1.3.2)

## V1.3.1

发布日期：2026-05-20

本次补丁版本主要 **同步 ant-design 6.4.3 P1 修复（Result / DatePicker / Select）、回灌上游 6.4.3 中 Table 与 Mentions 的性能优化**，并修复 **Image 运行时告警**。

**🐞 问题修复 Fixes**

* fix：同步 ant-design 6.4.3 P1 修复（Result / DatePicker / Select）—— [#541](https://github.com/antdv-next/antdv-next/pull/541)
* fix：修复 image 告警 —— [#539](https://github.com/antdv-next/antdv-next/pull/539)

**⚡ 性能优化 Performance**

* perf(table)：同步 ant-design 6.4.3 Table 性能优化与 `FilterResetProps` 重命名 —— [#542](https://github.com/antdv-next/antdv-next/pull/542)
* perf(mentions)：同步 ant-design 6.4.3 `getMentions` 减少遍历次数 —— [#543](https://github.com/antdv-next/antdv-next/pull/543)

**🧪 测试 Tests**

* test(Table)：为 `table-demo-expand-sticky` 表格组件新增测试用例 —— [#540](https://github.com/antdv-next/antdv-next/pull/540)

**完整变更日志**：[antdv-next@1.3.0...antdv-next@1.3.1](https://github.com/antdv-next/antdv-next/compare/antdv-next@1.3.0...antdv-next@1.3.1)

## V1.3.0

发布日期：2026-05-16

本次版本主要聚焦于 **同步 ant-design 至 6.4.2、新增 BorderBeam 组件、按照 antd v2 语义化标准重构 Notification / Message / Typography 等组件，并补齐 ConfigProvider 全局配置项**，同时修复 **TypeScript bundler 模式下深层导入失败、message 动画错位、Notification 无标题关闭按钮间距、Image popup.close 语义键命名** 等问题。

> ⚠️ 本版本包含若干破坏性改动，详情见 **破坏性变更** 章节。

**✨ 新功能 Features**

* feat：同步 ant-design@6.4.2，覆盖 Calendar / Splitter / Image / Wave / Modal / Drawer / ConfigProvider / Table / Tabs / Form / Menu / Tag / Tree / Tour / Typography / Notification / Message 等组件的功能与样式更新
* feat(border-beam)：新增 BorderBeam 边框流光组件，附带文档、demo 与单元测试
* feat(typography)：迁移到 antd 6.4 的 v2 语义化结构，支持 `actions.placement` 控制操作按钮组位置；新增 `root` / `actions` / `action` / `textarea` 语义化 key
* feat(notification)：升级到 vc-notification@2，支持 `title` / `description` / `icon` / `actions` / `progress` / `close` 等完整 v2 语义化插槽；新增 `_InternalListDoNotUseOrYouWillBeFired` 内部组件供文档预览
* feat(message)：同步 antd 6.4 v2 语义化结构（`title` / `wrapper` / `list` / `listContent`），新增 `_InternalListDoNotUseOrYouWillBeFired`
* feat(form)：新增 `help` / `helpItem` / `extra` 语义化 class 与 style 支持
* feat(transfer)：新增 `source` / `target` 嵌套语义化覆盖，支持按左右单侧定制 `section` / `header` / `title` / `body` / `list` / `item` / `itemIcon` / `itemContent` / `footer`
* feat(calendar)：新增 `itemContent` 语义化 class 与 style
* feat(modal, tour, tag, popconfirm, image, statistic, tree, tree-select, input, popconfirm)：补齐 `close` / `icon` / `clear` / `value` / `itemSwitcher` 等语义化 class 与 style
* feat(config-provider)：扩展全局组件配置，支持 Select `allowClear` / `showSearch` / `loadingIcon`、DatePicker / TimePicker `allowClear` / `clearIcon`、Modal infoIcon/successIcon/warningIcon/errorIcon、Upload `progress` / `accept`、Modal / Drawer `focusable`、Mentions `allowClear`、Cascader 系列 icon 等
* feat(menu)：item extra 布局与 tooltip padding 样式更新
* feat(mentions)：弹层 z-index 接入 `useZIndex`
* feat(cascader)：支持 ConfigProvider `searchIcon` / `clearIcon` / `removeIcon` / `suffixIcon`
* feat(table)：支持 ConfigProvider 列默认值 + 按列合并
* feat：升级 vc-notification@2.0.0-rc.4、vc-input@1.1.0-rc.3、vc-picker@1.1.0-rc.3、vc-table@1.1.0-rc.2、vc-select@1.1.0-rc.1、vc-slider@1.1.0-rc.1、vc-resize-observer@1.1.0-rc.1、vc-tour@1.1.0-rc.2 等

**💥 破坏性变更 Breaking Changes**

* **typography**：`classes.copy` / `classes.edit` / `classes.expand` / `classes.content`（及对应 `styles.*`）已移除，请改用统一的 `classes.action` / `styles.action`（单按钮）和 `classes.actions` / `styles.actions`（操作组容器）
* **message**：`classes.content` / `styles.content` 已移除，请改用 `classes.title` / `styles.title`；DOM 从 `notice-description > .custom-content` 改为 `notice-title`，type 修饰类从 root 挪到 `notice-wrapper`
* **transfer**：`classes.source` / `classes.target` 从扁平字符串改为嵌套对象。原 `classes={ source: 'foo' }` 写法需迁移为 `classes={ source: { section: 'foo' } }`
* **image**：`classes.popup.closeIcon` / `styles.popup.closeIcon` 已重命名为 `popup.close` / `popup.close`，与 vc-image 的内部命名对齐

**🐞 问题修复 Fixes**

* fix(pkg)：为 `./dist/*` 子路径导出增加 `index.d.ts` fallback，修复 TypeScript `moduleResolution: bundler` / `nodenext` 下深层类型导入失败的问题
* fix(message)：从 `move-up` 改为 `fade` 动画名，恢复与 antd 6.x 一致的进出场动画
* fix(message)：图标从内嵌 description 提升到 v2 的 icon 语义槽
* fix(notification)：可关闭通知没有标题时为 description 补充 `padding-inline-end`，避免文字与关闭按钮重叠
* fix(notification)：位置改用 `--notification-top` / `--notification-bottom` CSS 变量，避免 holder 占满高度
* fix(notification, message)：补回 v1 icon-wrapper 类，保持向后兼容
* fix(notification)：从 vc-notification 拆掉 onClose array merge / 无效 TransitionGroup tag 等问题（vc-notification 2.0.0-rc.2/rc.3 跟进）
* fix(border-beam)：将 `offsetPath` 圆角从 `200px` 调整为 `100px`，避免光束在转弯处断开

**📝 文档与 Demo**

* docs：新增 Notification / Message / Typography / Form / Transfer / Tag / Tour / Modal / Image / Calendar / Statistic / Tree / TreeSelect / Input / Popconfirm 语义化 DOM 预览 demo + 多语言 locale 描述
* docs(notification, message)：style-class demo 重构成 React 6.4 同款绿色/红色函数式样式示例
* docs(border-beam)：新增中英文文档、demo 与侧边栏注册

**🔄 内部依赖 Internal**

* 升级 vc-notification 至 2.0.0-rc.4（完整 v2 语义化结构 + height patcher 修复 + 离场动画修复）
* 升级 vc-input/picker/select/table/slider/resize-observer/tour/notification 等 rc 版本，详见 catalog
* 升级 vc-overflow 至 1.1.0-rc.1（RTL logical offset 修复）

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.2.2...antdv-next@1.3.0

## V1.2.2

发布日期：2026-04-28

本次版本主要聚焦于 **新增上一页/下一页翻页能力、支持 Table 泛型模式，并同步最新 antd 实现至 6.3.7**，同时修复 **Masonry 插槽类型、Card 空内容渲染、Button 动效、Form 字段行为以及 Table 虚拟滚动表头同步** 等问题，并进一步优化文档侧边栏、Descriptions 文档、列宽调整说明与同步文档内容。

**✨ 新功能 Features**

* feat：新增上一页和下一页翻页能力 by @selicens [#491](https://github.com/antdv-next/antdv-next/pull/491)
* feat：支持 Table 泛型模式 by @aibayanyu20 [#496](https://github.com/antdv-next/antdv-next/pull/496)
* feat：同步 antd 相关实现 by @aibayanyu20 [#505](https://github.com/antdv-next/antdv-next/pull/505)
* feat：同步 antd@6.3.7 by @aibayanyu20 [#507](https://github.com/antdv-next/antdv-next/pull/507)

**🐞 问题修复 Fixes**

* fix(masonry)：为 `itemRender` 插槽数据字段增加泛型类型支持 by @ayangweb [#490](https://github.com/antdv-next/antdv-next/pull/490)
* fix(card)：无内容时跳过空的 body 包裹层渲染 by @ayangweb [#493](https://github.com/antdv-next/antdv-next/pull/493)
* fix：修复 Button 动效问题 by @aibayanyu20 [#495](https://github.com/antdv-next/antdv-next/pull/495)
* fix：修复 Form 使用原始 name 时异常的问题 by @aibayanyu20 [#498](https://github.com/antdv-next/antdv-next/pull/498)
* fix：修复 Table 虚拟模式下表头滚动未生效的问题 by @aibayanyu20 [#499](https://github.com/antdv-next/antdv-next/pull/499)
* fix：修复 Form 自动补全未生效的问题 by @aibayanyu20 [#504](https://github.com/antdv-next/antdv-next/pull/504)

**📝 文档更新 Documentation**

* docs(menu)：优化侧边栏，支持在新标签页打开链接 by @cc-hearts [#485](https://github.com/antdv-next/antdv-next/pull/485)
* docs(descriptions)：更新 Descriptions 组件文档 by @jiangrong-devops [#501](https://github.com/antdv-next/antdv-next/pull/501)
* docs：修复调整列宽时触发非预期排序的问题 by @think-gem [#502](https://github.com/antdv-next/antdv-next/pull/502)
* docs：同步文档内容 by @aibayanyu20 [#506](https://github.com/antdv-next/antdv-next/pull/506)

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.2.1...antdv-next@1.2.2

## V1.2.1

发布日期：2026-04-20

本次版本主要聚焦于 **修复 Drawer、Transfer、Affix 以及 layer 模式图标颜色和静态方法国际化等交互与表现问题**，并进一步 **优化文档站点、同步 Transfer 示例与迁移文档内容，同时补充相关链接与测试快照更新**。

**🐞 问题修复 Fixes**

* fix(drawer)：修复 `afterOpenChange` 方法在初始化阶段触发两次的问题 by @selicens [#466](https://github.com/antdv-next/antdv-next/pull/466)
* fix(Transfer)：修复 Transfer 组件默认插槽在未指定 `direction` 的节点上渲染为空的问题 by @jiangrong-devops [#471](https://github.com/antdv-next/antdv-next/pull/471)
* fix(drawer)：修复 `getContainer` 为 `false` 时丢失 Esc 关闭行为的问题 by @ffgenius [#470](https://github.com/antdv-next/antdv-next/pull/470)
* fix(affix)：使用内容高度作为占位高度，修复占位高度异常问题 by @william-xue [#478](https://github.com/antdv-next/antdv-next/pull/478)
* fix：修复 layer 模式下图标颜色未生效，以及静态方法不支持国际化的问题 by @aibayanyu20 [#481](https://github.com/antdv-next/antdv-next/pull/481)

**📝 文档更新 Documentation**

* docs：优化站点文档 by @selicens [#467](https://github.com/antdv-next/antdv-next/pull/467)
* docs(Transfer)：同步 antd Transfer 组件示例文档 by @jiangrong-devops [#476](https://github.com/antdv-next/antdv-next/pull/476)
* docs：更新 `migration-antdv-next` 文档 by @think-gem [#474](https://github.com/antdv-next/antdv-next/pull/474)
* docs：回滚迁移文档更新 by @selicens [#480](https://github.com/antdv-next/antdv-next/pull/480)
* docs：补充相关链接 by @aibayanyu20 [#486](https://github.com/antdv-next/antdv-next/pull/486)

**🛠 重构与维护 Refactor & Maintenance**

* test(image)：更新快照以覆盖 `alt` 属性修复 by @cc-hearts [#479](https://github.com/antdv-next/antdv-next/pull/479)

---

**👏 新贡献者 New Contributors**

感谢以下社区贡献者的首次参与：

* @think-gem（[#474](https://github.com/antdv-next/antdv-next/pull/474)）

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.2.0...antdv-next@1.2.1

## V1.2.0

发布日期：2026-04-15

本次版本主要聚焦于 **补齐 Select 实例方法暴露、同步最新 antd 相关实现，并修复 Breadcrumb、Space、Tree、Upload 与 ConfigProvider 等组件在类型、布局和交互上的问题**，同时进一步 **完善 Spin 迁移文档、图标文案展示以及文档生成工作流与静态资源维护**。

**✨ 新功能 Features**

* feat(select)：暴露 `blur`、`focus` 与 `scrollTo` 实例方法 by @selicens [#448](https://github.com/antdv-next/antdv-next/pull/448)
* feat：同步最新 antd 相关实现 by @aibayanyu20 [#460](https://github.com/antdv-next/antdv-next/pull/460)

**🐞 问题修复 Fixes**

* fix：修复 Breadcrumb 插槽类型定义问题 by @aibayanyu20 [#447](https://github.com/antdv-next/antdv-next/pull/447)
* fix(space)：避免 `Space.Addon` 内容发生换行 by @selicens [#452](https://github.com/antdv-next/antdv-next/pull/452)
* fix(Tree)：修复 Tree 组件父节点内容多行时复选框整体未对齐的问题 by @jiangrong-devops [#431](https://github.com/antdv-next/antdv-next/pull/431)
* fix：修复 Upload 链接误跳转问题，并更新相关依赖 by @aibayanyu20 [#453](https://github.com/antdv-next/antdv-next/pull/453)
* fix：修复 Select 在 ConfigProvider 中 `getPopupContainer` 未生效的问题 by @aibayanyu20 [#456](https://github.com/antdv-next/antdv-next/pull/456)
* fix：修复 ConfigProvider 扩展属性未生效的问题 by @aibayanyu20 [#459](https://github.com/antdv-next/antdv-next/pull/459)

**📝 文档更新 Documentation**

* perf(docs)：优化 LLMs 文档生成工作流路径 by @cc-hearts [#444](https://github.com/antdv-next/antdv-next/pull/444)
* docs(spin)：补充 description API 与迁移文档说明 by @selicens [#449](https://github.com/antdv-next/antdv-next/pull/449)
* fix：修复文档中 Icon 与 Message 的展示文案问题 by @cc-hearts [#454](https://github.com/antdv-next/antdv-next/pull/454)
* fix：修正文档中 Timeline 的中文错别字 by @jasonren0403 [#457](https://github.com/antdv-next/antdv-next/pull/457)

**🛠 重构与维护 Refactor & Maintenance**

* chore(image)：更新图片资源地址 by @selicens [#445](https://github.com/antdv-next/antdv-next/pull/445)

---

**👏 新贡献者 New Contributors**

感谢以下社区贡献者的首次参与：

* @jasonren0403（[#457](https://github.com/antdv-next/antdv-next/pull/457)）

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.1.9...antdv-next@1.2.0


## V1.1.9

本次版本主要聚焦于 **修复 Tabs、Menu、FormItem 与 Image 等在 class、样式资源和表单标签表现上的问题**，并进一步 **优化 SSR 渲染场景下的样式完整性与类型性能表现**。

**🐞 问题修复 Fixes**

* fix(tabs)：修复 class 名重复的问题 by @selicens [#435](https://github.com/antdv-next/antdv-next/pull/435)
* fix：修复 SSR 渲染模式下 Menu 样式缺失的问题 by @aibayanyu20 [#437](https://github.com/antdv-next/antdv-next/pull/437)
* fix：修复 FormItem label 未生效的问题 by @aibayanyu20 [#441](https://github.com/antdv-next/antdv-next/pull/441)

**🛠 重构与维护 Refactor & Maintenance**

* chore(image)：更新图片资源地址 by @selicens [#436](https://github.com/antdv-next/antdv-next/pull/436)
* perf：优化类型性能 by @aibayanyu20 [#442](https://github.com/antdv-next/antdv-next/pull/442)

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.1.8...antdv-next@1.1.9


## V1.1.8

本次版本主要聚焦于 **修复 Input、ConfigProvider、Image、TimePicker 等在输入法输入、样式透传与触屏交互上的问题**，并进一步 **优化文档站排版、Tabs 示例、发布公告内容与 GitHub 编辑链接**。同时新增 Pro 项目初始化，并补充 Claude Code 协作说明与相关 CI 工作流。

**✨ 新功能 Features**

* feat：初始化 Pro 项目 by @aibayanyu20 [#422](https://github.com/antdv-next/antdv-next/pull/422)

**🐞 问题修复 Fixes**

* fix(input)：为 Input 增加 IME 输入法组合态保护，并支持 `changeOnComposing` 属性 by @shiqkuangsan [#417](https://github.com/antdv-next/antdv-next/pull/417)
* fix：修复 ConfigProvider 的 `style` 与 `class` 透传问题 by @aibayanyu20 [#420](https://github.com/antdv-next/antdv-next/pull/420)
* fix(image)：修复图片预览底部按钮样式异常问题 by @selicens [#430](https://github.com/antdv-next/antdv-next/pull/430)
* fix：修复 TimePicker 在触摸设备上列无法滚动的问题 by @aibayanyu20 [#433](https://github.com/antdv-next/antdv-next/pull/433)

**📝 文档更新 Documentation**

* docs(tabs)：更新可拖拽 Tabs 组件文档示例 by @jiangrong-devops [#412](https://github.com/antdv-next/antdv-next/pull/412)
* docs(blog)：优化发布公告内容及英文翻译 by @TAYUN [#413](https://github.com/antdv-next/antdv-next/pull/413)
* fix(docs)：修正文档中的 GitHub 编辑链接路径 by @lonewolfyx [#415](https://github.com/antdv-next/antdv-next/pull/415)
* fix(docs)：修复文档左侧对齐问题 by @ouyang108 [#425](https://github.com/antdv-next/antdv-next/pull/425)
* fix(docs)：对齐文档侧边菜单暗色主题 token 与背景样式 by @ffgenius [#428](https://github.com/antdv-next/antdv-next/pull/428)

**🛠 重构与维护 Refactor & Maintenance**

* chore：更新依赖 by @aibayanyu20 [#416](https://github.com/antdv-next/antdv-next/pull/416)
* chore：新增 `CLAUDE.md`，补充 Claude Code 协作说明 by @shiqkuangsan [#418](https://github.com/antdv-next/antdv-next/pull/418)
* ci：新增 Claude Code 工作流 by @shiqkuangsan [#419](https://github.com/antdv-next/antdv-next/pull/419)

---

**👏 新贡献者 New Contributors**

感谢以下社区贡献者的首次参与：

* @lonewolfyx（[#415](https://github.com/antdv-next/antdv-next/pull/415)）
* @TAYUN（[#413](https://github.com/antdv-next/antdv-next/pull/413)）
* @ouyang108（[#425](https://github.com/antdv-next/antdv-next/pull/425)）

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.1.7...antdv-next@1.1.8


## V1.1.7

本次版本主要聚焦于 **修复 cssinjs、Tree、Transfer、Image、Table、Menu 等在渲染、样式与交互细节上的问题**，并进一步 **优化文档站移动端适配、图标搜索交互以及多处文档描述与仓库链接内容**。同时同步了 antd 6.3.4 的部分细节表现。

**🐞 问题修复 Fixes**

* fix(cssinjs)：修复 cssinjs 渲染延迟问题，并同步 cssinjs 相关实现 by @aibayanyu20 [#403](https://github.com/antdv-next/antdv-next/pull/403)
* fix：修复图标分类标题国际化未生效问题 by @selicens [#404](https://github.com/antdv-next/antdv-next/pull/404)
* fix(popconfirm)：修复 `style-class` 示例容器 padding 未生效的问题 by @selicens [#405](https://github.com/antdv-next/antdv-next/pull/405)
* fix(Tree)：同步 antd 6.3.4，修复启用 `showLine` 时自定义 `switcherIcon` class 不正确的问题 by @selicens [#407](https://github.com/antdv-next/antdv-next/pull/407)
* fix(transfer)：同步 antd 6.3.4，修复渲染条目时非字符串 `render` 结果的处理问题 by @selicens [#408](https://github.com/antdv-next/antdv-next/pull/408)
* fix：同步 antd 6.3.4，为 SubMenu 父级菜单项应用自定义 hover 颜色 by @selicens [#409](https://github.com/antdv-next/antdv-next/pull/409)
* fix(image)：同步 antd 6.3.4，支持透传 `fetchPriority` 属性 by @selicens [#410](https://github.com/antdv-next/antdv-next/pull/410)
* fix(table)：修复开启 scroll 时列标题中的受控 Popover 被重复渲染的问题 by @aibayanyu20 [#411](https://github.com/antdv-next/antdv-next/pull/411)

**📝 文档更新 Documentation**

* docs：将 key 描述从 React 更新为 Vue，并补充 column key 相关说明 by @jiangrong-devops [#399](https://github.com/antdv-next/antdv-next/pull/399)
* feat(docs)：新增文档站移动端响应式适配 by @william-xue [#400](https://github.com/antdv-next/antdv-next/pull/400)
* docs(icon)：搜索图标后自动滚动到图标列表 by @z-kunf [#401](https://github.com/antdv-next/antdv-next/pull/401)
* docs：更新文档仓库地址 by @ayangweb [#406](https://github.com/antdv-next/antdv-next/pull/406)

---

**👏 新贡献者 New Contributors**

感谢以下社区贡献者的首次参与：

* @william-xue（[#400](https://github.com/antdv-next/antdv-next/pull/400)）
* @ayangweb（[#406](https://github.com/antdv-next/antdv-next/pull/406)）

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.1.6...antdv-next@1.1.7


## V1.1.6

本次版本主要聚焦于 **修复 Menu / Divider / Image 等组件在样式与交互细节上的问题**，并进一步 **完善 Modal 文档、暗色主题对比度逻辑与主题预览体验**。同时新增赞助页暗色风格收款二维码，补充社区支持入口。

**✨ 新功能 Features**

* feat(sponsor)：新增 darkingtail 的收款二维码，并适配暗色风格展示 by @darkingtail [#395](https://github.com/antdv-next/antdv-next/pull/395)
* feat(preview-theme)：主题预览改用 `antdv-style`，并同步复制主题代码能力 by @ffgenius [#397](https://github.com/antdv-next/antdv-next/pull/397)

**🐞 问题修复 Fixes**

* fix(menu)：在自定义 `collapsedIconSize` 场景下对齐折叠态图标 by @wxfengg [#385](https://github.com/antdv-next/antdv-next/pull/385)
* fix：修复 focus trap 问题 by @aibayanyu20 [#389](https://github.com/antdv-next/antdv-next/pull/389)
* fix(divider)：修复通过 attrs 传入 `class` 时未正确应用的问题 by @cc-hearts [#394](https://github.com/antdv-next/antdv-next/pull/394)
* fix：修复 Menu 首次高亮状态问题 by @aibayanyu20 [#396](https://github.com/antdv-next/antdv-next/pull/396)
* fix(image)：修复 `mask` 为 `true` 时的模糊遮罩表现 by @448847482 [#398](https://github.com/antdv-next/antdv-next/pull/398)

**📝 文档更新 Documentation**

* docs：修复 Modal 文档参数缺失问题 by @jauqasx [#388](https://github.com/antdv-next/antdv-next/pull/388)
* fix(docs)：优化暗色模式下主题选择器的对比度逻辑 by @wxfengg [#392](https://github.com/antdv-next/antdv-next/pull/392)

---

**👏 新贡献者 New Contributors**

感谢以下社区贡献者的首次参与：

* @wxfengg（[#385](https://github.com/antdv-next/antdv-next/pull/385)）
* @448847482（[#398](https://github.com/antdv-next/antdv-next/pull/398)）

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.1.5...antdv-next@1.1.6


## V1.1.5

本次版本主要聚焦于 **修复 Select / Layout / Grid / Form / Image 等组件的渲染、样式与交互问题**，并进一步 **增强 Playground 本地联调能力与补充文档内容**。同时新增公众号二维码入口，并同步修正文档描述与动态占位符相关问题。

**✨ 新功能 Features**

* feat(playground)：新增 `VC_LOCAL` 模式，便于本地调试 `@v-c/*` 包 by @shiqkuangsan [#371](https://github.com/antdv-next/antdv-next/pull/371)
* feat：新增微信公众号二维码 by @selicens [#380](https://github.com/antdv-next/antdv-next/pull/380)

**🐞 问题修复 Fixes**

* fix：修复 Select 渲染错误 by @aibayanyu20 [#370](https://github.com/antdv-next/antdv-next/pull/370)
* fix(style)：优化 Link 在 `focus-visible` 状态下的无障碍描边样式 by @darkingtail [#376](https://github.com/antdv-next/antdv-next/pull/376)
* fix(grid)：为媒体尺寸映射补充 `xxxl` 断点 by @darkingtail [#378](https://github.com/antdv-next/antdv-next/pull/378)
* fix(form)：移除必选标记中的硬编码 SimSun 字体 by @darkingtail [#377](https://github.com/antdv-next/antdv-next/pull/377)
* fix(image)：优化预览遮罩的模糊过渡效果与可移动状态下的鼠标样式 by @darkingtail [#375](https://github.com/antdv-next/antdv-next/pull/375)
* fix：修复 Layout class 重复添加的问题 by @aibayanyu20 [#379](https://github.com/antdv-next/antdv-next/pull/379)
* fix：修复动态 placeholder 问题 by @Rascal-Coder [#383](https://github.com/antdv-next/antdv-next/pull/383)

**📝 文档更新 Documentation**

* docs(table)：补充 Table props 性能相关文档说明 by @cc-hearts [#373](https://github.com/antdv-next/antdv-next/pull/373)
* docs：同步并修正文档索引页描述（zh-CN & en-US）by @jauqasx [#374](https://github.com/antdv-next/antdv-next/pull/374)

---

**👏 新贡献者 New Contributors**

感谢以下社区贡献者的首次参与：

* @jauqasx（[#374](https://github.com/antdv-next/antdv-next/pull/374)）

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.1.4...antdv-next@1.1.5


## V1.1.4

本次版本主要聚焦于 **补充 Menu / Collapse 的 SFC 用法与主题编辑能力**、**修复 Input.Search 与 TreeSelect 的交互与样式问题**，并进一步 **优化 SSR 表现与升级部分工具链依赖**。同时同步修正文档中的若干渲染和兼容性问题。

**✨ 新功能 Features**

* feat(editor)：使用 antd theme editor 作为主题编辑器 by @ffgenius [#365](https://github.com/antdv-next/antdv-next/pull/365)
* feat：为 Menu 与 Collapse 补充 SFC 用法支持 by @aibayanyu20 [#366](https://github.com/antdv-next/antdv-next/pull/366)

**🐞 问题修复 Fixes**

* fix：修复 TreeSelect hover 样式问题 by @aibayanyu20 [#362](https://github.com/antdv-next/antdv-next/pull/362)
* fix：修复 Input.Search 清空时重复触发两次事件的问题 by @aibayanyu20 [#361](https://github.com/antdv-next/antdv-next/pull/361)

**📝 文档更新 Documentation**

* docs(input)：补充 `clearIcon` 插槽文档说明 by @selicens [#355](https://github.com/antdv-next/antdv-next/pull/355)
* docs：修复 Chrome 低版本浏览器兼容性说明 by @aibayanyu20 [#357](https://github.com/antdv-next/antdv-next/pull/357)
* docs(table)：修复 Table 文档渲染错误 by @cc-hearts [#363](https://github.com/antdv-next/antdv-next/pull/363)
* docs(drawer/tabs/time-picker/upload)：修复相关文档渲染错误 by @cc-hearts [#364](https://github.com/antdv-next/antdv-next/pull/364)
* docs：修复并更新文档内容 by @aibayanyu20 [#367](https://github.com/antdv-next/antdv-next/pull/367)

**🛠 重构与维护 Refactor & Maintenance**

* perf：优化 SSR 性能 by @aibayanyu20 [#356](https://github.com/antdv-next/antdv-next/pull/356)
* chore：升级 Vite 版本并更新相关依赖 by @cc-hearts [#359](https://github.com/antdv-next/antdv-next/pull/359)
* chore：升级 Vitest 版本 by @cc-hearts [#360](https://github.com/antdv-next/antdv-next/pull/360)

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.1.3...antdv-next@1.1.4


## V1.1.3

本次版本主要聚焦于 **修复 Select / Form / InputNumber / Splitter 等组件的行为问题**，并进一步 **同步 Timeline 与 antd 6.3.2 的细节表现**。同时补充了文档站中一键打开 Playground 的能力，便于调试与示例联动查看。

**✨ 新功能 Features**

* feat：同步 antd 6.3.2 中 Timeline `showLine` 在自定义 `titleHeight` 场景下的对齐表现 by @selicens [#346](https://github.com/antdv-next/antdv-next/pull/346)

**🐞 问题修复 Fixes**

* fix：修复 Select 异常值处理问题 by @aibayanyu20 [#340](https://github.com/antdv-next/antdv-next/pull/340)
* fix：修复 Select 在 DOM attributes 中的 class 解析问题 by @aibayanyu20 [#343](https://github.com/antdv-next/antdv-next/pull/343)
* fix(splitter)：修复部分受控场景下 size 计算错误的问题 by @darkingtail [#347](https://github.com/antdv-next/antdv-next/pull/347)
* fix：修复 InputNumber `format` 场景下光标恢复未生效的问题 by @aibayanyu20 [#352](https://github.com/antdv-next/antdv-next/pull/352)
* fix：修复 Form `rules.validateTrigger` 错误，并支持新的表单规则 `tel` by @aibayanyu20 [#350](https://github.com/antdv-next/antdv-next/pull/350)

**📝 文档更新 Documentation**

* docs：新增在文档站中打开 Playground 的入口 by @aibayanyu20 [#339](https://github.com/antdv-next/antdv-next/pull/339)

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.1.1...antdv-next@1.1.3


## V1.1.1

本次版本主要聚焦于 **增强与 Ant Design 的 API 对齐**、**为更多组件补充 slot / SFC 用法支持**，并持续 **修复 Modal、Menu、Tree、Slider、Switch、Skeleton 等组件的行为问题**。同时补充了更多单元测试覆盖，并更新了文档站点内容。

**✨ 新功能 Features**

* feat：支持 Timeline / Descriptions / Breadcrumb 使用 SFC item 组件，并增强 Menu 的 slot 渲染，同时补充文档与测试 by @aibayanyu20 [#295](https://github.com/antdv-next/antdv-next/pull/295)
* feat：Form.Item 支持 `tooltip` / `help` / `label` / `extra` 插槽 by @aibayanyu20 [#301](https://github.com/antdv-next/antdv-next/pull/301)
* feat：新增 `MaskType` by @mengxianghan [#318](https://github.com/antdv-next/antdv-next/pull/318)
* feat：同步 Progress 与主题预览行为以对齐 antd by @han1548772930 [#329](https://github.com/antdv-next/antdv-next/pull/329)
* feat：同步 `sizeType` by @aibayanyu20 [#338](https://github.com/antdv-next/antdv-next/pull/338)

**🐞 问题修复 Fixes**

* fix(tour)：在 `panelRender` 中保留步骤级语义 class by @shiqkuangsan [#291](https://github.com/antdv-next/antdv-next/pull/291)
* fix(slider)：将 `tabindex` 属性名修正为 `tabIndex` by @shiqkuangsan [#296](https://github.com/antdv-next/antdv-next/pull/296)
* fix：修复 Message 校验时 label 使用问题 by @Rascal-Coder [#305](https://github.com/antdv-next/antdv-next/pull/305)
* fix：修复 Menu `keyPath` 顺序反转问题 by @aibayanyu20 [#311](https://github.com/antdv-next/antdv-next/pull/311)
* fix(modal)：修复默认 blur 模式未生效的问题，并更新相关说明 by @mengxianghan [#314](https://github.com/antdv-next/antdv-next/pull/314)
* fix：修复 Tooltip 图标渲染问题 by @aibayanyu20 [#313](https://github.com/antdv-next/antdv-next/pull/313)
* fix(modal)：为 `onCancel` 类型补充 `KeyboardEvent` 支持 by @utianhuan666 [#324](https://github.com/antdv-next/antdv-next/pull/324)
* fix：修复 Form.Item 未继承 ref 的问题 by @aibayanyu20 [#325](https://github.com/antdv-next/antdv-next/pull/325)
* fix：修复 Switch 受控模式问题 by @aibayanyu20 [#328](https://github.com/antdv-next/antdv-next/pull/328)
* fix：修复 Tree `checkedKeys` 为对象时的处理问题 by @aibayanyu20 [#333](https://github.com/antdv-next/antdv-next/pull/333)
* fix：修复 Segmented 动画问题 by @aibayanyu20 [#334](https://github.com/antdv-next/antdv-next/pull/334)
* fix：修复 Skeleton size 未生效的问题 by @aibayanyu20 [#337](https://github.com/antdv-next/antdv-next/pull/337)

**🧪 单元测试 Tests**

本版本为 Tabs、Tour、ColorPicker、cssinjs、Slider、Table、Image、FloatButton、TimePicker 等补充单元测试，提升回归保护能力。

* test(tabs)：新增单元测试 by @shiqkuangsan [#290](https://github.com/antdv-next/antdv-next/pull/290)
* test：补充 ColorPicker 与 cssinjs 单元测试 by @aibayanyu20 [#292](https://github.com/antdv-next/antdv-next/pull/292)
* test(tour)：新增单元测试 by @shiqkuangsan [#294](https://github.com/antdv-next/antdv-next/pull/294)
* test(slider)：新增单元测试 by @shiqkuangsan [#298](https://github.com/antdv-next/antdv-next/pull/298)
* test(table)：新增单元测试 by @shiqkuangsan [#302](https://github.com/antdv-next/antdv-next/pull/302)
* test(image)：新增单元测试 by @darkingtail [#307](https://github.com/antdv-next/antdv-next/pull/307)
* test(float-button)：新增单元测试 by @darkingtail [#306](https://github.com/antdv-next/antdv-next/pull/306)
* test(time-picker)：新增单元测试 by @shiqkuangsan [#308](https://github.com/antdv-next/antdv-next/pull/308)

**📝 文档更新 Documentation**

* docs：补充 SEO 性能优化 by @aibayanyu20 [#293](https://github.com/antdv-next/antdv-next/pull/293)
* docs(covers)：将 QRCode 属性名更正为 `QrCode`（驼峰命名）by @utianhuan666 [#299](https://github.com/antdv-next/antdv-next/pull/299)
* docs：更新文档并同步更新 LLM 脚本 by @aibayanyu20 [#322](https://github.com/antdv-next/antdv-next/pull/322)
* docs(table)：补充 column 文档说明 by @cc-hearts [#336](https://github.com/antdv-next/antdv-next/pull/336)

**🛠 重构与维护 Refactor & Maintenance**

* chore(cascader)：版本升级 by @cc-hearts [#304](https://github.com/antdv-next/antdv-next/pull/304)
* fix：移除重复的 `initMotionCommonLeave` 函数 by @utianhuan666 [#323](https://github.com/antdv-next/antdv-next/pull/323)
* fix(deps)：将 `@v-c/select` 升级至 `^1.0.17` by @shiqkuangsan [#326](https://github.com/antdv-next/antdv-next/pull/326)

---

**👏 新贡献者 New Contributors**

感谢以下社区贡献者的首次参与：

* @mengxianghan（[#314](https://github.com/antdv-next/antdv-next/pull/314)）

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.1.0...antdv-next@1.1.1


## V1.1.0

本次版本主要聚焦于 **同步 antd v6.3.1**、**修复组件行为与可访问性问题**，并进一步 **补充更多组件的单元测试覆盖**。同时包含文档更新、CI/脚本维护以及 sponsor/readme 优化。

**✨ 新功能 Features**

* feat(sponsor)：优化自定义赞助金额输入框样式 by @ffgenius [#250](https://github.com/antdv-next/antdv-next/pull/250)
* feat：同步 antd 6.3.1 by @ffgenius [#269](https://github.com/antdv-next/antdv-next/pull/269)
* feat(readme)：将贡献者图片改为 Open Collective 链接 by @ffgenius [#274](https://github.com/antdv-next/antdv-next/pull/274)
* feat：优化 prop types 性能 by @aibayanyu20 [#278](https://github.com/antdv-next/antdv-next/pull/278)

**🐞 问题修复 Fixes**

* fix(cascader)：补充 `popupClassName` 缺失的废弃提示 warning by @darkingtail [#242](https://github.com/antdv-next/antdv-next/pull/242)
* fix(collapse)：在 CollapsePanel no-arrow class 中使用 `prefixCls.value` by @shiqkuangsan [#244](https://github.com/antdv-next/antdv-next/pull/244)
* fix：修复 form directive 不生效并补充单元测试 by @aibayanyu20 [#243](https://github.com/antdv-next/antdv-next/pull/243)
* fix(tree)：放宽 `treeData` 类型以支持自定义数据节点 by @darkingtail [#260](https://github.com/antdv-next/antdv-next/pull/260)
* fix(pagination)：修复 change 事件触发问题 by @cc-hearts [#265](https://github.com/antdv-next/antdv-next/pull/265)
* fix(image)：配置 preview mask 时 cover slot 未渲染 by @shiqkuangsan [#272](https://github.com/antdv-next/antdv-next/pull/272)
* fix(skeleton)：同步 Skeleton DOM 元素样式 by @utianhuan666 [#258](https://github.com/antdv-next/antdv-next/pull/258)
* fix(checkbox)：支持 Checkbox 受控状态 by @cc-hearts [#275](https://github.com/antdv-next/antdv-next/pull/275)
* fix(notification)：修复 `classNames` 暴露 key 不一致问题 by @shiqkuangsan [#279](https://github.com/antdv-next/antdv-next/pull/279)
* fix(a11y)：为 Radio 与 Segmented 应用 `prefers-reduced-motion` by @darkingtail [#281](https://github.com/antdv-next/antdv-next/pull/281)
* fix(auto-complete)：修复自定义输入框 placeholder 默认展示问题 by @cc-hearts [#283](https://github.com/antdv-next/antdv-next/pull/283)
* fix(tabs)：修复 onPrevClick/onNextClick 废弃警告未清理问题 by @shiqkuangsan [#287](https://github.com/antdv-next/antdv-next/pull/287)
* fix(tabs)：修复 `renderTabBar` 属性变量遮蔽问题 by @shiqkuangsan [#286](https://github.com/antdv-next/antdv-next/pull/286)
* fix：修复 slick 高度问题 by @aibayanyu20 [#288](https://github.com/antdv-next/antdv-next/pull/288)
* fix：修复 Table loading 与无数据空状态展示问题 by @aibayanyu20 [#289](https://github.com/antdv-next/antdv-next/pull/289)

**🧪 单元测试 Tests**

本版本为 DatePicker、Progress、Collapse、Popconfirm、Drawer、Message、Dropdown、Mentions、Notification 等组件补充单元测试，提升回归保护能力。

* test(date-picker)：新增单元测试 by @aibayanyu20 [#233](https://github.com/antdv-next/antdv-next/pull/233)
* test(progress)：为 Progress 组件新增单元测试 by @darkingtail [#246](https://github.com/antdv-next/antdv-next/pull/246)
* test(collapse)：为 Collapse 组件新增单元测试 by @shiqkuangsan [#247](https://github.com/antdv-next/antdv-next/pull/247)
* test(popconfirm)：为 Popconfirm 组件新增单元测试 by @darkingtail [#248](https://github.com/antdv-next/antdv-next/pull/248)
* test(drawer)：为 Drawer 组件新增单元测试 by @darkingtail [#252](https://github.com/antdv-next/antdv-next/pull/252)
* test(message)：为 Message 组件新增单元测试 by @darkingtail [#263](https://github.com/antdv-next/antdv-next/pull/263)
* test(dropdown)：为 Dropdown 组件新增单元测试 by @shiqkuangsan [#266](https://github.com/antdv-next/antdv-next/pull/266)
* test(mentions)：为 Mentions 组件新增单元测试 by @shiqkuangsan [#270](https://github.com/antdv-next/antdv-next/pull/270)
* test(notification)：为 Notification 组件新增单元测试 by @shiqkuangsan [#284](https://github.com/antdv-next/antdv-next/pull/284)

**📝 文档更新 Documentation**

* fix(docs)：调整 modal lock 场景下滚动条宽度样式 by @han1548772930 [#245](https://github.com/antdv-next/antdv-next/pull/245)
* docs：补充浏览器直接引入示例 by @selicens [#255](https://github.com/antdv-next/antdv-next/pull/255)
* docs(typography)：修复 `enterIcon` 属性描述格式 by @wujighostking [#262](https://github.com/antdv-next/antdv-next/pull/262)
* docs(cascader)：补充语义化 DOM 并新增单元测试 by @ffgenius [#261](https://github.com/antdv-next/antdv-next/pull/261)
* chore(docs)：为 shiqkuangsan 增加 sponsor 二维码 by @shiqkuangsan [#271](https://github.com/antdv-next/antdv-next/pull/271)

**🛠 重构与维护 Refactor & Maintenance**

* ci：调整 docs scripts generate 流程 by @aibayanyu20 [#249](https://github.com/antdv-next/antdv-next/pull/249)
* chore(select/image/util)：版本升级 by @cc-hearts [#277](https://github.com/antdv-next/antdv-next/pull/277)

---

**👏 新贡献者 New Contributors**

感谢以下社区贡献者的首次参与：

* @han1548772930（[#245](https://github.com/antdv-next/antdv-next/pull/245)）
* @utianhuan666（[#258](https://github.com/antdv-next/antdv-next/pull/258)）

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.0.5...antdv-next@1.1.0


## V1.0.5

本次版本主要聚焦于 **组件交互与数据流相关问题修复**，并进一步 **补充单元测试覆盖**。包含 Tooltip、DatePicker、Autocomplete、Select、Descriptions 以及应用级 class/style 处理等修复。

**🐞 问题修复 Fixes**

* fix：修复被动清空时 `v-model` 值未正确清除的问题 by @aibayanyu20 [#228](https://github.com/antdv-next/antdv-next/pull/228)
* fix(tooltip)：修复显示箭头时位置计算错误的问题 by @cc-hearts [#231](https://github.com/antdv-next/antdv-next/pull/231)
* fix：改进双向绑定与单向数据流处理 by @aibayanyu20 [#230](https://github.com/antdv-next/antdv-next/pull/230)
* fix：修复 app class 与 style ref 解构问题 by @aibayanyu20 [#232](https://github.com/antdv-next/antdv-next/pull/232)
* fix：修复 Autocomplete 按 Enter 后输入内容被自动清空的问题 by @aibayanyu20 [#234](https://github.com/antdv-next/antdv-next/pull/234)
* fix(descriptions)：在根节点渲染 `id` 属性 by @shiqkuangsan [#236](https://github.com/antdv-next/antdv-next/pull/236)
* fix：修复 DatePicker 手动清空无效的问题 by @aibayanyu20 [#237](https://github.com/antdv-next/antdv-next/pull/237)
* fix：修复 Select `showSearchConfig` 配置问题 by @aibayanyu20 [#240](https://github.com/antdv-next/antdv-next/pull/240)

**🧪 单元测试 Tests**

本版本为 Splitter、Steps 与 Popover 组件补充单元测试，提升回归保护能力。

* test(splitter)：新增单元测试 by @cc-hearts [#227](https://github.com/antdv-next/antdv-next/pull/227)
* test(steps)：新增单元测试 by @z-kunf [#222](https://github.com/antdv-next/antdv-next/pull/222)
* test(popover)：为 Popover 组件新增单元测试 by @shiqkuangsan [#239](https://github.com/antdv-next/antdv-next/pull/239)

---

**👏 新贡献者 New Contributors**

感谢以下社区贡献者的首次参与：

* @z-kunf（[#222](https://github.com/antdv-next/antdv-next/pull/222)）

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.0.4...antdv-next@1.0.5


## V1.0.4

本次版本主要聚焦于 **单元测试覆盖率提升**、**组件行为问题修复**，以及 **文档 / Playground 工具链改进**，同时包含样式同步、项目结构优化，并增强了 **Nuxt 兼容性**。

**✨ 新功能 Features**

* feat：新增 TS / JS 代码源码展示 by @cc-hearts [#187](https://github.com/antdv-next/antdv-next/pull/187)
* feat(playground)：新增用于调试的 playground by @cc-hearts [#192](https://github.com/antdv-next/antdv-next/pull/192)
* feat：同步 antd 样式 by @aibayanyu20 [#223](https://github.com/antdv-next/antdv-next/pull/223)
* 增强 Nuxt 兼容性（修复 cssinjs priority / order attr 异常）by @aibayanyu20 [#217](https://github.com/antdv-next/antdv-next/pull/217)

**🐞 问题修复 Fixes**

* fix(colorPicker)：修复 `arrow` 属性无效问题 by @ffgenius [#182](https://github.com/antdv-next/antdv-next/pull/182)
* fix：修复 git worktrees 下 `verify-commit.js` 执行失败 by @shiqkuangsan [#193](https://github.com/antdv-next/antdv-next/pull/193)
* fix(config-provider)：为 `PASSED_PROPS` 补充缺失的 masonry 配置 by @shiqkuangsan [#198](https://github.com/antdv-next/antdv-next/pull/198)
* fix(tabs)：修复 `content` 与 slot `content` 不响应问题 by @ming4762 [#197](https://github.com/antdv-next/antdv-next/pull/197)
* fix：playground 重构后更新 `demoTest` 路径 by @shiqkuangsan [#201](https://github.com/antdv-next/antdv-next/pull/201)
* fix(calendar)：在 select demo 中使用正确的 `Dayjs` 类型与 `v-model:value` by @shiqkuangsan [#202](https://github.com/antdv-next/antdv-next/pull/202)
* fix：修复 Select hover range 问题 by @aibayanyu20 [#207](https://github.com/antdv-next/antdv-next/pull/207)
* fix(card)：补充 `update:activeTabKey` 事件并新增单元测试 by @darkingtail [#213](https://github.com/antdv-next/antdv-next/pull/213)
* fix(tree-select)：修复事件重复透传问题 by @ming4762 [#210](https://github.com/antdv-next/antdv-next/pull/210)

**🧪 单元测试 Tests**

本版本为多个组件补充并扩展了单元测试，进一步提升测试覆盖率与回归保护能力。

* test(skeleton)：新增单元测试 by @shiqkuangsan [#183](https://github.com/antdv-next/antdv-next/pull/183)
* test(typography)：新增 wrapper 与语义化测试 by @shiqkuangsan [#194](https://github.com/antdv-next/antdv-next/pull/194)
* test(statistic)：新增单元测试 by @shiqkuangsan [#191](https://github.com/antdv-next/antdv-next/pull/191)
* test(spin)：新增单元测试 by @shiqkuangsan [#189](https://github.com/antdv-next/antdv-next/pull/189)
* test(tag)：新增单元测试 by @shiqkuangsan [#190](https://github.com/antdv-next/antdv-next/pull/190)
* test(masonry)：新增单元测试 by @shiqkuangsan [#204](https://github.com/antdv-next/antdv-next/pull/204)
* test(timeline)：新增单元测试 by @shiqkuangsan [#205](https://github.com/antdv-next/antdv-next/pull/205)
* test(tooltip)：新增 Tooltip 单元测试 by @cc-hearts [#211](https://github.com/antdv-next/antdv-next/pull/211)
* test(checkbox)：为 Checkbox 与 CheckboxGroup 新增单元测试 by @darkingtail [#216](https://github.com/antdv-next/antdv-next/pull/216)
* test(cascader)：为 Cascader 与 CascaderPanel 新增单元测试 by @darkingtail [#215](https://github.com/antdv-next/antdv-next/pull/215)
* test(carousel)：为 Carousel 新增单元测试 by @darkingtail [#214](https://github.com/antdv-next/antdv-next/pull/214)
* test(grid)：为 Row 与 Col 组件新增单元测试 by @shiqkuangsan [#218](https://github.com/antdv-next/antdv-next/pull/218)
* test(radio)：为 Radio / RadioGroup / RadioButton 新增单元测试 by @shiqkuangsan [#219](https://github.com/antdv-next/antdv-next/pull/219)
* test(descriptions)：为 Descriptions 组件新增单元测试 by @shiqkuangsan [#220](https://github.com/antdv-next/antdv-next/pull/220)

**📝 文档更新 Documentation**

* docs：支持 layer mode by @aibayanyu20 [#186](https://github.com/antdv-next/antdv-next/pull/186)
* docs：支持 sponsor 展示 by @aibayanyu20 [#208](https://github.com/antdv-next/antdv-next/pull/208)

**🛠 重构与维护 Refactor & Maintenance**

* refactor：优化项目结构 by @ffgenius [#195](https://github.com/antdv-next/antdv-next/pull/195)

---

**👏 新贡献者 New Contributors**

感谢以下社区贡献者的首次参与：

* @ming4762（[#197](https://github.com/antdv-next/antdv-next/pull/197)）

**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.0.3...antdv-next@1.0.4


## V1.0.3

本次版本以 **测试覆盖率提升、文档修复以及稳定性优化** 为主，同时同步了 antd v6.3.0，并对 css-in-js 进行了性能优化。

**✨ 新功能 Features**

* 同步 **antd v6.3.0** 并优化 css-in-js 性能（#163）
* 支持 SSR，并为 ColorPicker / TimePicker / DatePicker 新增 `valueFormat`（#177）
* 同步 Skeleton 组件（#171）
* 文档站支持自定义主题（#166、#178）
* Avatar 与 AvatarGroup 新增单元测试（#126）

**🐞 问题修复 Fixes**

* 修复 trigger 点击无法关闭的问题（#134）
* 修复 Modal 在 info/success/warning 模式下取消按钮隐藏（#167）
* 修复 TreeSelect 多选 Checkbox 样式问题（#169）
* 修复 Progress 动画溢出问题（#173）
* 修复 Layout Sider 响应式折叠逻辑（#158、#155）
* 修复 eslint 配置类型错误（#142）
* 修复变量引用错误（#180）


**🧪 单元测试 Tests**

本版本大幅补充组件测试与语义 DOM 测试，包括：

Avatar、Badge、Breadcrumb、Button、Calendar、Divider、Empty、Flex、Input、InputNumber、Layout、QRCode、Rate、Result、Segmented、Space、Switch、Transfer、Tree、TreeSelect 等组件。

相关 PR：#128、#130、#136、#137、#140、#143、#145、#147、#148、#151、#154、#156、#159、#160、#161、#162、#172、#175、#176


**📝 文档更新 Documentation**

* 修复 DatePicker、Select、Upload、Drawer、Image、Anchor、Pagination 等 API 文档格式问题
* 更新 Layout 文档中 breakpoint 与 collapse 回调类型
* 修复 Grid 文档语法
* 修复 FloatButton API 示例
* 更新 Button 文档链接

相关 PR：#131、#132、#133、#135、#138、#139、#144、#146、#150、#153、#164、#181

---

**👏 新贡献者 New Contributors**

感谢以下社区贡献者的首次参与：

* @Darkingtail
* @shiqkuangsan
* @wujighostking
* @rookie-orange


**Full Changelog**
https://github.com/antdv-next/antdv-next/compare/antdv-next@1.0.2...antdv-next@1.0.3


## V1.0.2

**新功能**

* feat：同步 Ant Design v6.2.3（@aibayanyu20）[#102](https://github.com/antdv-next/antdv-next/pull/102)
* feat：新增 `prepare` 脚本（@qianYuanJ）[#109](https://github.com/antdv-next/antdv-next/pull/109)
* docs：文档新增全局搜索（@aibayanyu20）[#122](https://github.com/antdv-next/antdv-next/pull/122)

**问题修复**

* fix(input-number)：修复 min/max 响应丢失问题并移除多余的 console 输出（@selicens）[#104](https://github.com/antdv-next/antdv-next/pull/104)
* fix：修复 CSS 变量计算错误（@ffgenius）[#107](https://github.com/antdv-next/antdv-next/pull/107)
* fix：修复 Vue Language Tools 事件提示缺失问题（@aibayanyu20）[#108](https://github.com/antdv-next/antdv-next/pull/108)
* fix：修复 RangePicker 相关问题（@aibayanyu20）[#112](https://github.com/antdv-next/antdv-next/pull/112)
* fix(popconfirm)：修复在 Promise 场景下异步关闭失效的问题（@selicens）[#114](https://github.com/antdv-next/antdv-next/pull/114)
* fix：修复 Menu 标题默认值为 `null` 的问题（@aibayanyu20）[#125](https://github.com/antdv-next/antdv-next/pull/125)

**重构与维护**

* refactor(i18n)：集中管理 i18n 文件（@ffgenius）[#116](https://github.com/antdv-next/antdv-next/pull/116)
* chore(i18n)：将内联语言配置抽离为统一文件（@ffgenius）[#124](https://github.com/antdv-next/antdv-next/pull/124)
* chore：更新文档（@yushi0114）[#111](https://github.com/antdv-next/antdv-next/pull/111)

**测试**

* test(typography)：新增测试用例（@cc-hearts）[#115](https://github.com/antdv-next/antdv-next/pull/115)
* test(auto-complete)：补充单元测试并完善语义化 DOM（@ffgenius）[#119](https://github.com/antdv-next/antdv-next/pull/119)
* test(select)：补充单元测试并完善语义化 DOM（@ffgenius）[#121](https://github.com/antdv-next/antdv-next/pull/121)

**文档**

* docs：修复 Vite 使用章节中的拼写问题（@dzzzzzy）[#118](https://github.com/antdv-next/antdv-next/pull/118)
* fix(docs)：修复 i18n 章节中的文档错误（@dzzzzzy）[#120](https://github.com/antdv-next/antdv-next/pull/120)

**新贡献者**

* @qianYuanJ 首次贡献（[#109](https://github.com/antdv-next/antdv-next/pull/109)）
* @yushi0114 首次贡献（[#111](https://github.com/antdv-next/antdv-next/pull/111)）
* @dzzzzzy 首次贡献（[#118](https://github.com/antdv-next/antdv-next/pull/118)）

**完整更新记录**
[https://github.com/antdv-next/antdv-next/compare/antdv-next@1.0.1...antdv-next@1.0.2](https://github.com/antdv-next/antdv-next/compare/antdv-next@1.0.1...antdv-next@1.0.2)

## V1.0.0 - 2026-02-03

- 同步更新至 Ant Design v6.2.2版本
- 修复若干已知问题，提升组件稳定性
- 替换`classNames` -> `classes`
- 优化`Select.Option`使用`options`代替，对于相关Select类型的组件都做了相同的优化处理
- 优化`Checkbox.Group`使用`options`代替
- 优化`Radio.Group`使用`options`代替
- 更多参考[升级指南](/docs/vue/migration-antdv-next)
