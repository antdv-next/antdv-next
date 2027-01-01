---
category: Components
group: Data Display
title: Table
description: A table displays rows of data.
cover: https://mdn.alipayobjects.com/huamei_7uahnr/afts/img/A*3yz3QqMlShYAAAAAAAAAAAAADrJ8AQ/original
coverDark: https://mdn.alipayobjects.com/huamei_7uahnr/afts/img/A*Sv8XQ50NB40AAAAAAAAAAAAADrJ8AQ/original
---

## When To Use

- To display a collection of structured data.
- To sort, search, paginate, filter data.

## How To Use

Specify `dataSource` of Table as an array of data.

```vue
<script setup lang="ts">
const dataSource = [
  {
    key: '1',
    name: 'Mike',
    age: 32,
    address: '10 Downing Street',
  },
  {
    key: '2',
    name: 'John',
    age: 42,
    address: '10 Downing Street',
  },
]

const columns = [
  {
    title: 'Name',
    dataIndex: 'name',
    key: 'name',
  },
  {
    title: 'Age',
    dataIndex: 'age',
    key: 'age',
  },
  {
    title: 'Address',
    dataIndex: 'address',
    key: 'address',
  },
]
</script>

<template>
  <a-table :data-source="dataSource" :columns="columns" />
</template>
```

## Examples {#examples}

<demo-group>
  <demo src="./demo/basic.vue">Basic</demo>
  <demo src="./demo/bordered.vue">Bordered</demo>
  <demo src="./demo/ajax.vue">Ajax</demo>
  <demo src="./demo/pagination.vue">Pagination</demo>
  <demo src="./demo/size.vue">Size</demo>
  <demo src="./demo/sticky.vue">Sticky Header</demo>
  <demo src="./demo/fixed-header.vue">Fixed Header</demo>
  <demo src="./demo/auto-height.vue">Auto Height</demo>
  <demo src="./demo/fixed-columns.vue">Fixed Columns</demo>
  <demo src="./demo/fixed-columns-header.vue">Fixed Columns & Header</demo>
  <demo src="./demo/fixed-gapped-columns.vue">Wide Fixed Columns</demo>
  <demo src="./demo/narrow.vue">Narrow Table</demo>
  <demo src="./demo/responsive.vue">Responsive</demo>
  <demo src="./demo/grouping-columns.vue">Grouped Columns</demo>
  <demo src="./demo/colspan-rowspan.vue">Rowspan & Colspan</demo>
  <demo src="./demo/summary.vue">Summary</demo>
  <demo src="./demo/custom-empty.vue">Custom Empty</demo>
  <demo src="./demo/custom-filter-panel.vue">Custom Filter Panel</demo>
  <demo src="./demo/custom-filter-close.vue">Close Custom Filter Panel</demo>
  <demo src="./demo/filter-search.vue">Filter Search</demo>
  <demo src="./demo/filter-in-tree.vue">Tree Filter</demo>
  <demo src="./demo/head.vue">Sorting & Filtering</demo>
  <demo src="./demo/multiple-sorter.vue">Multiple Sorter</demo>
  <demo src="./demo/order-column.vue">Order Columns</demo>
  <demo src="./demo/hidden-columns.vue">Hidden Columns</demo>
  <demo src="./demo/drag-sorting.vue">Drag Row Sorting</demo>
  <demo src="./demo/drag-sorting-handler.vue">Drag Handle Sorting</demo>
  <demo src="./demo/resizable-column.vue">Resizable Column</demo>
  <demo src="./demo/edit-row.vue">Edit Row</demo>
  <demo src="./demo/edit-cell.vue">Edit Cell</demo>
  <demo src="./demo/ellipsis.vue">Ellipsis</demo>
  <demo src="./demo/ellipsis-custom-tooltip.vue">Custom Ellipsis Tooltip</demo>
  <demo src="./demo/expand.vue">Expand</demo>
  <demo src="./demo/expand-all.vue">Expand all rows</demo>
  <demo src="./demo/expand-sticky.vue">Expand Sticky</demo>
  <demo src="./demo/nested-table.vue">Nested Table</demo>
  <demo src="./demo/tree-data.vue">Tree Data</demo>
  <demo src="./demo/row-selection.vue">Row Selection</demo>
  <demo src="./demo/row-selection-row-click.vue">Row Click Selection</demo>
  <demo src="./demo/row-selection-custom.vue">Custom Selection</demo>
  <demo src="./demo/row-selection-and-operation.vue">Selection Operations</demo>
  <demo src="./demo/reset-filter.vue">Reset Filter</demo>
  <demo src="./demo/virtual-list.vue">Virtual List</demo>
  <demo src="./demo/style-class.vue">Style & Class</demo>
  <demo src="./demo/dynamic-settings.vue">Dynamic Settings</demo>
  <demo src="./demo/cell-slot.vue">Header & Body Cell Slots</demo>
</demo-group>

## API

### Props

Common props ref：[Common props](/docs/vue/common-props)

| Property | Description | Type | Default | Version | [Global Config](/components/config-provider#component-config) |
| --- | --- | --- | --- | --- | --- |
| bordered | Whether to show all table borders | boolean | false | - | × |
| classes | Customize class for each semantic structure inside the component. Supports object or function. | Record\<[SemanticDOM](#semantic-dom), string\> \| (info: \{ props \})=> Record\<[SemanticDOM](#semantic-dom), string\> | - | - | ✓ |
| column | Default props for every column. See [Column](#column). It only applies when the column does not define the same property. | Partial\<[ColumnType](#column)\> | - | - | ✓ |
| columns |  Columns of table | [ColumnsType](#column)\[\] | - | - | × |
| components | Override default table elements, including row and expand-all icons through `ExpandIcon` | [components](#components) | - | `ExpandIcon`: 1.7.0 | × |
| dataSource | Data record array to be displayed | object[] | - | - | × |
| expandable | Config expandable content | [expandable](#expandable) | - |  | ✓ |
| footer | Table footer renderer. You can also use the `#footer` slot. | VueNode \| function(currentPageData) | - | - | × |
| getPopupContainer | The render container of dropdowns in table| (triggerNode) => HTMLElement | () => TableHtmlElement | - | × |
| loading | Loading status of table | boolean \| [Spin Props](/components/spin#props) | false | - | × |
| locale | The i18n text including filter, sort, empty text, etc | object | [默认值](https://github.com/ant-design/ant-design/blob/6dae4a7e18ad1ba193aedd5ab6867e1d823e2aa4/components/locale/zh_CN.tsx#L20-L37) | - | × |
| pagination |Config of pagination. You can ref table pagination [config](#pagination) or full [`pagination`](/components/pagination) document, hide it by setting it to `false` | false \| TablePaginationConfig | - | - | × |
| rowClassName | Row's className | function(record, index): string | - |  | × |
| rowKey | Row's unique key, could be a string or function that returns a string | string \| function(record): string | `key` | - | ✓ |
| rowSelection | Row selection [config](#rowselection) | object | - | - | × |
| rowHoverable | Row hover | boolean | true | - | × |
| scroll | Whether the table can be scrollable, [config](#scroll) | object | - | - | ✓ |
| showHeader | Whether to show table header | boolean | true | - | × |
| showSorterTooltip | The header show next sorter direction tooltip. It will be set as the property of Tooltip if its type is object | boolean \| [Tooltip props](/components/tooltip) & `{target?: 'full-header' \| 'sorter-icon' }` | \{ target: 'full-header' \} | - | × |
| size | Size of table | `large` \| `medium` \| `small` | `large` |  | × |
| sortDirections | Supported sort way, could be `ascend`, `descend` | Array | \[`ascend`, `descend`] | - | × |
| sticky | Set sticky header and scroll bar | boolean \| `{offsetHeader?: number, offsetSummary?: number, offsetScroll?: number, getContainer?: () => Window \| HTMLElement}` | - | - | × |
| styles | Customize inline style for each semantic structure inside the component. Supports object or function. | Record\<[SemanticDOM](#semantic-dom), CSSProperties\> \| (info: \{ props \})=> Record\<[SemanticDOM](#semantic-dom), CSSProperties\> | - | - | ✓ |
| summary | Summary content renderer. You can also use the `#summary` slot. | VueNode \| function(currentPageData) | - | - | × |
| tableLayout | The [table-layout](https://developer.mozilla.org/en-US/docs/Web/CSS/table-layout) attribute of table element | - \| `auto` \| `fixed` | -<hr />`fixed` when header/columns are fixed, or using `column.ellipsis`  |  | × |
| title | Table title renderer. You can also use the `#title` slot. | VueNode \| function(currentPageData) | - | - | × |
| dropdownPrefixCls | - | string | - | - | × |
| virtual | Support virtual list | boolean | - | - | × |
| onHeaderRow | Set props on per header row, the returned object is merged onto the `<tr>` element | function(columns, index) | - | - | × |
| onRow | Set props on per row, the returned object is merged onto the `<tr>` element | function(record, index) | - | - | × |

### Events

| Event | Description | Type | Version |
| --- | --- | --- | --- |
| change | Callback executed when pagination, filters or sorter is changed | (     pagination: TablePaginationConfig,     filters: Record&lt;string, FilterValue \| null&gt;,     sorter: SorterResult&lt;RecordType&gt; \| SorterResult&lt;RecordType&gt;[],     extra: TableCurrentDataSource&lt;RecordType&gt;,   ) =&gt; void | - |
| update:expandedRowKeys | - | (keys: readonly Key[]) =&gt; void | - |
| scroll | Triggered when the table body is scrolled. Note that only vertical scrolling will trigger the event when `virtual` | (event: Event) =&gt; void | - |
| resizeColumn | Fired once per drag after a `resizable` column is resized; `columnKey` is the key the width is tracked by (the column `key`, or a positional key when unset) | (width: number, column: ColumnType, columnKey: Key) =&gt; void | 1.5.5 |

<h4>onRow Usage</h4>

This applies to `onRow`, `onHeaderRow`, `column.onCell`, and `column.onHeaderCell`. They are callback props rather than events: the table calls them and merges the returned object onto the corresponding row or cell element, so pass them as props.

```vue
<template>
  <a-table
    :columns="columns"
    :data-source="dataSource"
    :on-row="onRow"
    :on-header-row="onHeaderRow"
  />
</template>

<script setup lang="ts">
import type { TableProps } from 'antdv-next'

const onRow: TableProps['onRow'] = (record, index) => {
  return {
    onClick: (event) => {}, // click row
    onDblclick: (event) => {}, // double click row
    onContextmenu: (event) => {}, // right button click row
    onMouseenter: (event) => {}, // mouse enter row
    onMouseleave: (event) => {}, // mouse leave row
  }
}

const onHeaderRow: TableProps['onHeaderRow'] = (columns, index) => {
  return {
    onClick: (event) => {}, // click header row
  }
}
</script>
```

### Slots

| Slot | Description | Type | Version |
| --- | --- | --- | --- |
| title | Table title renderer | (data: readonly RecordType[]) =&gt; any | - |
| footer | Table footer renderer | (data: readonly RecordType[]) =&gt; any | - |
| summary | Summary content | (data: readonly RecordType[]) =&gt; any | - |
| emptyText | - | () =&gt; any | - |
| expandIcon | - | (info: any) =&gt; any | - |
| expandedRowRender | - | (ctx: &#123; record: RecordType, index: number, indent: number, expanded: boolean &#125;) =&gt; any | - |
| headerCell | - | (ctx: &#123; column: ColumnType&lt;RecordType&gt;, index: number, text: any &#125;) =&gt; any | - |
| bodyCell | - | (ctx: &#123; column: ColumnType&lt;RecordType&gt;, index: number, text: any, record: RecordType &#125;) =&gt; any | - |
| filterDropdown | - | (ctx: FilterDropdownProps & &#123; column: ColumnType&lt;RecordType&gt; &#125;) =&gt; any | - |
| filterIcon | - | (ctx: &#123; column: ColumnType&lt;RecordType&gt;, filtered: boolean &#125;) =&gt; any | - |

### Column

One of the Table `columns` prop for describing the table's columns, Column has the same API.

| Property | Description | Type | Default | Version |
| --- | --- | --- | --- | --- |
| align | The specify which way that column is aligned | `left` \| `right` \| `center` | `left` | - |
| className | The className of this column | string | - | - |
| colSpan | Span of this column's title | number | - | - |
| dataIndex | Display field of the data record, support nest path by string array | string \| string\[] | - | - |
| defaultFilteredValue | Default filtered values | string\[] | - | - |
| filterResetToDefaultFilteredValue | click the reset button, whether to restore the default filter | boolean | false | - |
| defaultSortOrder | Default order of sorted values | `ascend` \| `descend` | - | - |
| ellipsis | The ellipsis cell content, not working with sorter and filters for now.<br />tableLayout would be `fixed` when `ellipsis` is `true` or `{ showTitle?: boolean }` | boolean \| \{ showTitle?: boolean \} | false | - |
| filterDropdown | Customized filter overlay | VueNode \| (props: [FilterDropdownProps](https://github.com/antdv-next/antdv-next/blob/main/packages/antdv-next/src/table/interface.ts#L94)) => VueNode | - | - |
| filtered | Whether the `dataSource` is filtered | boolean | false | - |
| filteredValue | Controlled filtered value, filter icon will highlight | string\[] | - | - |
| filterIcon | Customized filter icon | VueNode \| (filtered: boolean) => VueNode | - | - |
| filterOnClose | Whether to trigger filter when the filter menu closes | boolean | true | - |
| filterMultiple | Whether multiple filters can be selected | boolean | true | - |
| filterMode | To specify the filter interface | 'menu' \| 'tree' | 'menu' | - |
| filterSearch | Whether to be searchable for filter menu | boolean \| function(input, record):boolean | false | - |
| filters | Filter menu config | object\[] | - | - |
| filterDropdownProps | Customized dropdown props | [DropdownProps](/components/dropdown#api) | - | - |
| fixed | (IE not support) Set column to be fixed: `true`(same as `'start'`) `'start'` `'end'` | boolean \| string | false | - |
| key | Unique key of this column, you can ignore this prop if you've set a unique `dataIndex` | string | - |  |
| render | Renderer of the table cell. `value` is the value of current cell; `record` is the value object of current row; `index` is the row number. The return value should be a VueNode | (value: V, record: T, index: number): VueNode | - | - |
| resizable | Whether the column can be resized by dragging its header edge; leaf columns only. Enables horizontal scroll and `tableLayout="fixed"`. Widths are tracked by `key`, so give the column a stable `key` when columns can be added, removed or reordered; use numeric `width` values | boolean | false | 1.5.5 |
| responsive | The list of breakpoints at which to display this column. Always visible if not set | [Breakpoint](https://github.com/antdv-next/antdv-next/blob/main/packages/antdv-next/src/_util/responsiveObserver.ts#L9)\[] | - | - |
| rowScope | Set scope attribute for all cells in this column | `row` \| `rowgroup` | - | - |
| shouldCellUpdate | Control cell render logic | (record, prevRecord) => boolean | - | - |
| showSorterTooltip | If header show next sorter direction tooltip, override `showSorterTooltip` in table | boolean \| [Tooltip props](/components/tooltip) & `{target?: 'full-header' \| 'sorter-icon' }` | \{ target: 'full-header' \} | - |
| sortDirections | Supported sort way, override `sortDirections` in `Table`, could be `ascend`, `descend` | Array | \[`ascend`, `descend`] | - |
| sorter | Sort function for local sort, see [Array.sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort)'s compareFunction. If it is server-side sorting, set to `true`, but if you want to support multi-column sorting, you can set it to `{ multiple: number }` | function \| boolean \| \{ compare: function, multiple: number \} | - | - |
| sortOrder | Order of sorted values: `ascend` `descend` `null` | `ascend` \| `descend` \| null | - | - |
| sortIcon | Customized sort icon | (props: \{ sortOrder \}) => VueNode | - | - |
| title | Title of this column | VueNode \| (\{ sortColumns, filters \}) => VueNode | - | - |
| width | Width of this column ([width not working?](https://github.com/ant-design/ant-design/issues/13825#issuecomment-449889241)) | string \| number | - | - |
| minWidth | Min width of this column; the width floor when `tableLayout="auto"` and the drag lower bound when `resizable` (default 40) | number | - | - |
| maxWidth | The drag upper bound when `resizable`, unlimited by default. It only limits dragging, not the rendered width: a column stretched to fill the table can still be wider. If it is smaller than the `minWidth` lower bound, `minWidth` wins | number | - | 1.9.1 |
| hidden | Hidden this column | boolean | false | - |
| onCell | Set props on per cell | function(record, rowIndex) | - | - |
| onFilter | Function that determines if the row is displayed when filtered | function(value, record) => boolean | - | - |
| onHeaderCell | Set props on per header cell | function(column) | - | - |

### ColumnGroup

| Property | Description               | Type      | Default |
| -------- | ------------------------- | --------- | ------- |
| title    | Title of the column group | VueNode | -       |

### components

| Property | Description | Type | Default |
| --- | --- | --- | --- |
| table | Customize table element | Component | - |
| header.table | Customize header table element | Component | - |
| header.wrapper | Customize header wrapper element | Component | - |
| header.row | Customize header row element | Component | - |
| header.cell | Customize header cell element | Component | - |
| body | Customize body render function or body element collection | Function \| object | - |
| body.wrapper | Customize body wrapper element | Component | - |
| body.row | Customize body row element | Component | - |
| body.cell | Customize body cell element | Component | - |
| ExpandIcon | Customize row and expand-all icons. Receives `{ type: 'row' \| 'all', prefixCls, record, expanded, expandable, onClick }` | Component | - |

### pagination

Properties for pagination.

| Property | Description | Type | Default |
| --- | --- | --- | --- |
| placement | Specify the placement of `Pagination`, could be`topStart` \| `topCenter` \| `topEnd` \|`bottomStart` \| `bottomCenter` \| `bottomEnd` \| `none` | Array | \[`bottomEnd`] |

More about pagination, please check [`Pagination`](/components/pagination).

### expandable

Properties for expandable.

| Property | Description | Type | Default | Version |
| --- | --- | --- | --- | --- |
| childrenColumnName | The column contains children to display | string | children | - |
| columnTitle | Set the title of the expand column | VueNode \| ({ expandIcon }) => VueNode | - | function: 1.7.0 |
| columnWidth | Set the width of the expand column | string \| number | - | - |
| defaultExpandAllRows | Expand all rows initially | boolean | false | - |
| defaultExpandedRowKeys | Initial expanded row keys | string\[] | - | - |
| expandedRowClassName | Expanded row's className | string \| (record, index, indent) => string | - | - |
| expandedRowKeys | Current expanded row keys | string\[] | - | - |
| expandedRowRender | Expanded container render for each row | function(record, index, indent, expanded): VueNode | - | - |
| ~~expandIcon~~ | Deprecated. Use `components.ExpandIcon` instead. This remains a row-only fallback | function(props): VueNode | - | - |
| expandRowByClick | Whether to expand row by clicking anywhere in the whole row | boolean | false | - |
| fixed | Whether the expansion icon is fixed. Optional true `left` `right` | boolean \| string | false | - |
| forceRender | Force render expanded row content before expansion. In virtual mode, only rows currently mounted by the virtual list are force-rendered; off-screen rows may still be unmounted | boolean | false | - |
| indentSize | Indent size in pixels of tree data | number | 15 | - |
| rowExpandable | Enable row can be expandable | (record) => boolean | - | - |
| showExpandAll | Show a header control to expand or collapse all expandable rows already loaded on the current page. Supports `expandedRowRender` and tree data. This action does not trigger `onExpand` for each row. Use `onExpandAll` to handle lazy loading | boolean | false | 1.7.0, tree data: 1.9.0 |
| showExpandColumn | Show expand column | boolean | true | - |
| onExpand | Callback executed when the row expand icon is clicked | function(expanded, record) | - | - |
| onExpandAll | Callback executed when the expand-all icon is clicked | (expanded: boolean) => void | - | 1.7.0 |
| onExpandedRowsChange | Callback executed when the expanded rows change | function(expandedRows) | - | - |

### rowSelection

Properties for row selection.

| Property | Description | Type | Default | Version |
| --- | --- | --- | --- | --- |
| align | Set the alignment of selection column | `left` \| `right` \| `center` | `left` | - |
| checkStrictly | Check table row precisely; parent row and children rows are not associated | boolean | true | - |
| columnTitle | Set the title of the selection column | VueNode \| (originalNode: VueNode) => VueNode | - | - |
| columnWidth | Set the width of the selection column | string \| number | `32px` | - |
| fixed | Fixed selection column on the left | boolean | - | - |
| getCheckboxProps | Get Checkbox or Radio props | function(record) | - | - |
| getTitleCheckboxProps | Get title Checkbox props | function() | - | - |
| hideSelectAll | Hide the selectAll checkbox and custom selection | boolean | false | - |
| preserveSelectedRowKeys | Keep selection `key` even when it removed from `dataSource` | boolean | - | - |
| renderCell | Renderer of the table cell. Same as `render` in column | (checked: boolean, record: T, index: number, originNode: VueNode): VueNode | - | - |
| selectedRowKeys | Controlled selected row keys | string\[] \| number\[] | \[] | - |
| defaultSelectedRowKeys | Default selected row keys | string\[] \| number\[] | \[] | - |
| selections | Custom selection [config](#selection), only displays default selections when set to `true` | object\[] \| boolean | - | - |
| type | `checkbox` or `radio` | `checkbox` \| `radio` | `checkbox` | - |
| onCell | Set props on per cell. Same as `onCell` in column | function(record, rowIndex) | - | - |
| onChange | Callback executed when selected rows change | function(selectedRowKeys, selectedRows, info: \{ type \}) | - | - |
| onSelect | Callback executed when select/deselect one row | function(record, selected, selectedRows, nativeEvent) | - | - |

### scroll

| Property | Description | Type | Default | Version | [Global Config](/components/config-provider#component-config) |
| --- | --- | --- | --- | --- | --- |
| scrollToFirstRowOnChange | Whether to scroll to the top of the table when paging, sorting, filtering changes | boolean | - | - | ✓ |
| x | Set horizontal scrolling, can also be used to specify the width of the scroll area, could be number, percent value, true and ['max-content'](https://developer.mozilla.org/en-US/docs/Web/CSS/width#max-content) | string \| number \| true | - | - | ✓ |
| y | Set vertical scrolling, can also be used to specify the height of the scroll area, could be string or number | string \| number | - | - | ✓ |

### selection

| Property | Description | Type | Default |
| --- | --- | --- | --- |
| key | Unique key of this selection | string | - |
| text | Display text of this selection | VueNode | - |
| onSelect | Callback executed when this selection is clicked | function(changeableRowKeys) | - |

## Semantic DOM {#semantic-dom}

<demo src="./demo/_semantic.vue" simplify></demo>

## Design Token

<ComponentTokenTable component="Table" />

See [Customize Theme](/docs/vue/customize-theme) to learn how to use Design Token.

## FAQ

### How should I troubleshoot Table performance issues? {#faq-table-performance}

Vue DevTools may add extra overhead when profiling complex tables, especially with many rows or cells. If you notice obvious lag, please try disabling Vue DevTools or testing in a clean browser environment first. If the performance issue can still be reproduced in a normal runtime, feel free to provide a minimal reproduction so we can continue to investigate.
