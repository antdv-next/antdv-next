import type { FloatButtonProps } from './FloatButton'
import type { FloatButtonGroupProps } from './FloatButtonGroup'
import { clsx } from '@v-c/util'
import { omit } from 'es-toolkit'
import { computed, defineComponent, toRaw } from 'vue'
import { pureAttrs } from '../_util/hooks'
import { useConfig } from '../config-provider/context'
import { useConfigField } from '../config-provider/hooks/useConfigField'
import BackTop from './BackTop'
import FloatButton, { floatButtonPrefixCls } from './FloatButton'
import FloatButtonGroup from './FloatButtonGroup'

export interface PureFloatButtonProps extends Omit<FloatButtonProps, 'target'> {
  backTop?: boolean
}

type ClassNamesType = PureFloatButtonProps['classes'] | FloatButtonGroupProps['classes']
type StylesType = PureFloatButtonProps['styles'] | FloatButtonGroupProps['styles']

export interface PurePanelProps
  extends Omit<PureFloatButtonProps, 'classes' | 'styles'>,
  Omit<FloatButtonGroupProps, 'classes' | 'styles'> {
  /** Convert to FloatGroup when configured */
  items?: PureFloatButtonProps[]
  classes?: ClassNamesType
  styles?: StylesType
}

const PureFloatButton = defineComponent<PureFloatButtonProps>(
  (props, { slots, attrs }) => {
    return () => {
      const rawProps = toRaw(props)
      if (rawProps.backTop) {
        return (
          <BackTop
            {...attrs as any}
            {...omit(rawProps, ['backTop'])}
            visibilityHeight={0}
            v-slots={slots}
          />
        )
      }
      return (
        <FloatButton
          {...omit(rawProps, ['backTop'])}
          v-slots={slots}
          {...attrs as any}
        />
      )
    }
  },
  {
    name: 'AFloatButtonPure',
    inheritAttrs: false,
  },
)

const PurePanel = defineComponent<PurePanelProps>(
  (props, { attrs, slots }) => {
    const getPrefixCls = useConfigField(useConfig(), 'getPrefixCls')
    const prefixCls = computed(() => getPrefixCls.value?.(floatButtonPrefixCls, props.prefixCls))
    const pureCls = computed(() => `${prefixCls.value}-pure`)

    const renderItems = () => (
      props.items ?? []
    ).map((item, index) => (
      <PureFloatButton
        key={index}
        {...item}
      />
    ))

    return () => {
      const rawProps = toRaw(props)
      if (rawProps.items && rawProps.items.length) {
        return (
          <FloatButtonGroup
            {...pureAttrs(attrs)}
            {...omit(rawProps, ['items', 'classes', 'styles'])}
            class={clsx((attrs as any).class, pureCls.value)}
            classes={rawProps.classes as FloatButtonGroupProps['classes']}
            styles={rawProps.styles as FloatButtonGroupProps['styles']}
            v-slots={{ default: () => renderItems() }}
          />
        )
      }

      return (
        <PureFloatButton
          {...pureAttrs(attrs)}
          {...omit(rawProps, ['items'])}
          class={clsx((attrs as any).class, pureCls.value)}
          classes={rawProps.classes as FloatButtonProps['classes']}
          styles={rawProps.styles as FloatButtonProps['styles']}
          v-slots={slots}
        />
      )
    }
  },
  {
    name: 'AFloatButtonPurePanel',
    inheritAttrs: false,
  },
)

export default PurePanel
