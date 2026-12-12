import type { ButtonProps } from '../button'
import type { TourProps, TourStepProps } from './interface.ts'
import { CloseOutlined } from '@antdv-next/icons'
import { clsx } from '@v-c/util'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { defineComponent, toRaw } from 'vue'
import { isRenderable } from '../_util/is'
import { getSlotPropsFnRun } from '../_util/tools.ts'
import Button from '../button'
import defaultLocale from '../locale/en_US'
import useLocale from '../locale/useLocale'

interface TourPanelProps {
  stepProps: Omit<TourStepProps, 'closable' | 'classNames'> & {
    closable?: Exclude<TourStepProps['closable'], boolean>
  }
  current: number
  type?: TourProps['type']
  indicatorsRender?: TourProps['indicatorsRender']
  classes?: TourProps['classes']
  styles?: TourProps['styles']
  actionsRender?: TourProps['actionsRender']
  prevButtonProps?: (params: { current: number, isFirst: boolean, isLast: boolean }) => any
  nextButtonProps?: (params: { current: number, isFirst: boolean, isLast: boolean }) => any
}

// Due to the independent design of Panel, it will be too coupled to put in rc-tour,
// so a set of Panel logic is implemented separately in antd.

const TourPanel = defineComponent<
  TourPanelProps
>(
  (props) => {
    const [contextLocaleGlobal] = useLocale('global', defaultLocale.global)
    const [contextLocaleTour] = useLocale('Tour', defaultLocale.Tour)

    return () => {
      const rawProps = toRaw(props)
      const { stepProps, current, type, indicatorsRender, actionsRender } = rawProps

      const {
        prefixCls,
        total = 1,
        title,
        onClose,
        onPrev,
        onNext,
        onFinish,
        cover,
        description,
        nextButtonProps,
        prevButtonProps,
        type: stepType,
        closable,
        classes = {},
        styles = {},
      } = stepProps
      const ariaProps = pickAttrs(closable ?? {}, true)

      const mergedType = stepType ?? type

      const resolvedCloseIcon = getSlotPropsFnRun(
        {},
        { closeIcon: closable?.closeIcon },
        'closeIcon',
      )

      const mergedCloseIcon = (
        <button
          type="button"
          onClick={onClose}
          class={clsx(`${prefixCls}-close`, classes.close)}
          style={styles.close}
          aria-label={contextLocaleGlobal?.value.close}
          {...ariaProps}
        >
          {resolvedCloseIcon || <CloseOutlined class={`${prefixCls}-close-icon`} />}
        </button>
      )

      const isLastStep = current === total - 1

      const prevBtnClick: ButtonProps['onClick'] = (e) => {
        onPrev?.()
        prevButtonProps?.onClick?.(e)
      }

      const nextBtnClick: ButtonProps['onClick'] = (e) => {
        if (isLastStep) {
          onFinish?.()
        }
        else {
          onNext?.()
        }
        nextButtonProps?.onClick?.(e)
      }

      const _title = getSlotPropsFnRun({}, { title }, 'title')
      const headerNode = isRenderable(_title)
        ? (
            <div class={clsx(`${prefixCls}-header`, classes.header)} style={styles.header}>
              <div class={clsx(`${prefixCls}-title`, classes.title)} style={styles.title}>
                {_title}
              </div>
            </div>
          )
        : null

      const _description = getSlotPropsFnRun({}, { description }, 'description')
      const descriptionNode = isRenderable(_description)
        ? (
            <div
              class={clsx(`${prefixCls}-description`, classes.description)}
              style={styles.description}
            >
              {_description}
            </div>
          )
        : null

      const _cover = getSlotPropsFnRun({}, { cover }, 'cover')
      const coverNode = isRenderable(_cover)
        ? (
            <div class={clsx(`${prefixCls}-cover`, classes.cover)} style={styles.cover}>
              {_cover}
            </div>
          )
        : null

      let mergedIndicatorNode: any
      if (indicatorsRender) {
        mergedIndicatorNode = indicatorsRender(current, total)
      }
      else {
        mergedIndicatorNode = [...Array.from({ length: total }).keys()].map<any>(
          (stepItem, index) => (
            <span
              key={stepItem}
              class={clsx(
                index === current && `${prefixCls}-indicator-active`,
                `${prefixCls}-indicator`,
                classes.indicator,
              )}
              style={styles.indicator}
            />
          ),
        )
      }
      const mainBtnType = mergedType === 'primary' ? 'default' : 'primary'
      const secondaryBtnProps: ButtonProps = {
        type: 'default',
        ghost: mergedType === 'primary',
      }

      const prevButtonPropsChild = getSlotPropsFnRun({}, prevButtonProps ?? {}, 'children')
      let _prevBtn = rawProps?.prevButtonProps?.({ current, isFirst: current === 0, isLast: isLastStep })
      _prevBtn = Array.isArray(_prevBtn) ? _prevBtn : [_prevBtn]
      _prevBtn = filterEmpty(_prevBtn).filter(Boolean)
      if (!_prevBtn.length) {
        _prevBtn = prevButtonPropsChild
      }

      const nextButtonPropsChild = getSlotPropsFnRun({}, nextButtonProps ?? {}, 'children')
      let _nextBtn = rawProps?.nextButtonProps?.({ current, isFirst: current === 0, isLast: isLastStep })
      _nextBtn = Array.isArray(_nextBtn) ? _nextBtn : [_nextBtn]
      _nextBtn = filterEmpty(_nextBtn).filter(Boolean)
      if (!_nextBtn.length) {
        _nextBtn = nextButtonPropsChild
      }

      // Exclude `children` from spread — it is extracted above for slot content
      // and must not leak as a DOM prop onto the <button> element.
      const {
        children: _prevChildren,
        onClick: _prevOnClick,
        ...prevBtnRest
      } = prevButtonProps ?? {} as any
      const {
        children: _nextChildren,
        onClick: _nextOnClick,
        ...nextBtnRest
      } = nextButtonProps ?? {} as any

      const defaultActionsNode = (
        <>
          {current !== 0
            ? (
                <Button
                  size="small"
                  {...secondaryBtnProps}
                  {...prevBtnRest}
                  onClick={prevBtnClick}
                  class={clsx(`${prefixCls}-prev-btn`, prevButtonProps?.class)}
                >
                  {_prevBtn ?? contextLocaleTour?.value?.Previous}
                </Button>
              )
            : null}
          <Button
            size="small"
            type={mainBtnType}
            {...nextBtnRest}
            onClick={nextBtnClick}
            class={clsx(`${prefixCls}-next-btn`, nextButtonProps?.class)}
          >
            { _nextBtn ?? (isLastStep ? contextLocaleTour?.value?.Finish : contextLocaleTour?.value?.Next)}
          </Button>
        </>
      )
      return (
        <div class={`${prefixCls}-panel`}>
          <div class={clsx(`${prefixCls}-section`, classes.section)} style={styles.section}>
            {closable && mergedCloseIcon}
            {coverNode}
            {headerNode}
            {descriptionNode}
            <div class={clsx(`${prefixCls}-footer`, classes.footer)} style={styles.footer}>
              {total > 1 && (
                <div
                  class={clsx(`${prefixCls}-indicators`, classes.indicators)}
                  style={styles.indicators}
                >
                  {mergedIndicatorNode}
                </div>
              )}
              <div class={clsx(`${prefixCls}-actions`, classes.actions)} style={styles.actions}>
                {actionsRender
                  ? actionsRender(defaultActionsNode, { current, total })
                  : defaultActionsNode}
              </div>
            </div>
          </div>
        </div>
      )
    }
  },
  {
    name: 'TourPanel',
    inheritAttrs: false,
  },
)

export default TourPanel
