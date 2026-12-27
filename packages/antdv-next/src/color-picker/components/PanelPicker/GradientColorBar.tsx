import type { GradientColor } from '../../color'
import type { PanelPickerContextProps } from '../../context'
import { computed, defineComponent, shallowRef, toRaw } from 'vue'
import { AggregationColor } from '../../color'
import { getGradientPercentColor } from '../../util'
import { GradientColorSlider } from '../ColorSlider'

function sortColors(colors: { percent: number, color: string }[]) {
  return [...colors].sort((a, b) => a.percent - b.percent)
}

export interface GradientColorBarProps extends PanelPickerContextProps {
  colors: GradientColor
}

/**
 * GradientColorBar will auto show when the mode is `gradient`.
 */
export default defineComponent<GradientColorBarProps>(
  (props) => {
    const isGradient = computed(() => props.mode === 'gradient')

    const colorList = computed(() => props.colors.map(info => ({
      percent: info.percent,
      color: info.color.toRgbString(),
    })))

    const values = computed(() => colorList.value.map(info => info.percent))

    // Snapshot of the colors at drag start. Drag indexes refer to this order.
    const colorsRef = shallowRef(colorList.value)

    // The last color of the current drag. The bound value may not follow it.
    let draggingColor: AggregationColor | undefined

    const onDragColorChange = (nextColors: { percent: number, color: string }[]) => {
      draggingColor = new AggregationColor(nextColors)
      props.onChange?.(draggingColor, true)
    }

    const onDragStart = ({ rawValues, draggingIndex, draggingValue }: { rawValues: number[], draggingIndex: number, draggingValue: number }) => {
      if (rawValues.length > colorList.value.length) {
        // Add new node
        const newPointColor = getGradientPercentColor(colorList.value, draggingValue)
        const nextColors = [...colorList.value]
        nextColors.splice(draggingIndex, 0, {
          percent: draggingValue,
          color: newPointColor,
        })

        colorsRef.value = nextColors
      }
      else {
        colorsRef.value = colorList.value
      }

      props.onGradientDragging(true)
      onDragColorChange(sortColors(colorsRef.value))
    }

    const onDragChange = ({ deleteIndex, draggingIndex, draggingValue }: { deleteIndex: number, draggingIndex: number, draggingValue: number }) => {
      let nextColors = [...colorsRef.value]

      if (deleteIndex !== -1) {
        nextColors.splice(deleteIndex, 1)
      }
      else {
        ;(nextColors as any)[draggingIndex] = {
          ...nextColors[draggingIndex],
          percent: draggingValue,
        }

        nextColors = sortColors(nextColors)
      }

      onDragColorChange(nextColors)
    }

    const onKeyDelete = (index: number) => {
      // A gradient needs at least two stops
      if (colorList.value.length <= 2) {
        return
      }

      const nextColors = [...colorList.value]
      nextColors.splice(index, 1)

      if (props.activeIndex >= nextColors.length) {
        props.onActive(nextColors.length - 1)
      }

      const nextColor = new AggregationColor(nextColors)

      props.onChange?.(nextColor)
      props.onChangeComplete?.(nextColor)
    }

    const onInternalChangeComplete = () => {
      const nextColor = draggingColor ?? new AggregationColor(colorList.value)
      draggingColor = undefined
      props.onChangeComplete?.(nextColor)

      const stopCount = nextColor.getColors().length
      if (props.activeIndex >= stopCount) {
        props.onActive(stopCount - 1)
      }

      props.onGradientDragging(false)
    }

    return () => {
      const rawProps = toRaw(props)
      if (!isGradient.value) {
        return null
      }

      return (
        <GradientColorSlider
          min={0}
          max={100}
          prefixCls={rawProps.prefixCls}
          className={`${rawProps.prefixCls}-gradient-slider`}
          colors={colorList.value}
          color={null as any}
          value={values.value}
          range
          onChangeComplete={onInternalChangeComplete}
          disabled={false}
          type="gradient"
          activeIndex={rawProps.activeIndex}
          onActive={rawProps.onActive}
          onDragStart={onDragStart}
          onDragChange={onDragChange}
          onKeyDelete={onKeyDelete}
        />
      )
    }
  },
  {
    name: 'GradientColorBar',
    inheritAttrs: false,
  },
)
