import type { EmptyEmit } from '../_util/type.ts'
import type { AggregationColor } from './color'
import type { ColorFormatType, ColorPickerProps, ModeType } from './interface'
import { computed, defineComponent, toRaw } from 'vue'
import Divider from '../divider'
import PanelPicker from './components/PanelPicker'
import PanelPresets from './components/PanelPresets'
import {
  usePanelPickerProvider,
  usePanelPresetsProvider,
} from './context'

export interface ColorPickerPanelProps extends ColorPickerProps {
  mode: ModeType
  onModeChange: (mode: ModeType) => void
  modeOptions: any[]
  value: AggregationColor
  onChange: (value?: AggregationColor, fromPicker?: boolean) => void
  onChangeComplete?: (value: AggregationColor) => void
  activeIndex: number
  onActive: (index: number) => void
  gradientDragging: boolean
  onGradientDragging: (dragging: boolean) => void
  onClear?: () => void
  onFormatChange?: (format?: ColorFormatType) => void
  panelRender?: ColorPickerProps['panelRender']
}

export default defineComponent<
  ColorPickerPanelProps,
  EmptyEmit,
  string
>(
  (props) => {
    const colorPickerPanelPrefix = `${props.prefixCls}-inner`

    const innerPanel = () => (
      <div class={`${colorPickerPanelPrefix}-content`}>
        <PanelPicker />
        {Array.isArray(props.presets) ? <Divider /> : null}
        <PanelPresets />
      </div>
    )
    usePanelPresetsProvider(computed(() => props as any))
    usePanelPickerProvider(computed(() => props as any))
    return () => {
      const rawProps = toRaw(props)
      return (
        <div class={colorPickerPanelPrefix}>
          {typeof rawProps.panelRender === 'function'
            ? rawProps.panelRender({
                panel: innerPanel(),
                extra: { components: {
                  Picker: PanelPicker,
                  Presets: PanelPresets,
                } },
              })
            : innerPanel()}
        </div>
      )
    }
  },
  {
    name: 'AColorPickerPanel',
    inheritAttrs: false,
  },
)
