import { LoadingOutlined } from '@antdv-next/icons'
import { classNames } from '@v-c/util'
import { getTransitionProps } from '@v-c/util/dist/utils/transition'
import { defineComponent, toRaw, Transition } from 'vue'
import IconWrapper from './IconWrapper.tsx'

interface InnerLoadingIconProps {
  prefixCls: string
}
const InnerLoadingIcon = defineComponent<InnerLoadingIconProps>(
  (props) => {
    return () => {
      const rawProps = toRaw(props)
      const { prefixCls } = rawProps
      const mergedIconCls = classNames(`${prefixCls}-loading-icon`)
      return (
        <IconWrapper prefixCls={prefixCls} class={mergedIconCls}>
          <LoadingOutlined />
        </IconWrapper>
      )
    }
  },
  {
    name: 'InnerLoadingIcon',
  },
)

export interface DefaultLoadingIconProps {
  prefixCls: string
  existIcon: boolean
  loading?: boolean | object
  /** Whether the button is still mounting, the icon does not animate then */
  isMount: () => boolean
}

const DefaultLoadingIcon = defineComponent<DefaultLoadingIconProps>(
  (props, { attrs }) => {
    const scheduleMotionFrame = (cb: () => void) => {
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(cb)
      }
      else {
        setTimeout(cb, 0)
      }
    }

    function resetStyle(el: Element) {
      const element = el as HTMLElement
      element.style.width = ''
      element.style.opacity = ''
      element.style.transform = ''
    }

    function onBeforeEnter(el: Element) {
      const element = el as HTMLElement
      element.style.width = '0px'
      element.style.opacity = '0'
      element.style.transform = 'scale(0)'
    }

    function onEnter(el: Element) {
      const element = el as HTMLElement
      void element.offsetWidth
      scheduleMotionFrame(() => {
        element.style.width = `${element.scrollWidth}px`
        element.style.opacity = '1'
        element.style.transform = 'scale(1)'
      })
    }

    function onBeforeLeave(el: Element) {
      const element = el as HTMLElement
      element.style.width = `${element.scrollWidth}px`
      element.style.opacity = '1'
      element.style.transform = 'scale(1)'
    }

    function onLeave(el: Element) {
      const element = el as HTMLElement
      void element.offsetWidth
      scheduleMotionFrame(() => {
        element.style.width = '0px'
        element.style.opacity = '0'
        element.style.transform = 'scale(0)'
      })
    }
    return () => {
      const rawProps = toRaw(props)
      const { prefixCls, loading, existIcon, isMount } = rawProps
      const visible = !!loading

      if (existIcon) {
        return <InnerLoadingIcon prefixCls={prefixCls} {...attrs} />
      }
      return (
        <Transition
          {...getTransitionProps(`${prefixCls}-loading-icon-motion`, { appear: !isMount() })}
          onBeforeEnter={onBeforeEnter}
          onEnter={onEnter}
          onAfterEnter={resetStyle}
          onBeforeLeave={onBeforeLeave}
          onLeave={onLeave}
        >
          {visible ? <InnerLoadingIcon prefixCls={prefixCls} {...attrs} /> : null}
        </Transition>

      )
    }
  },
)
export default DefaultLoadingIcon
