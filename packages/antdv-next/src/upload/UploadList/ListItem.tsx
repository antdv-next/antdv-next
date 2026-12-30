import type { SlotsType } from 'vue'
import type { EmptyEmit } from '../../_util/type.ts'
import type {
  ItemRender,
  UploadFile,
  UploadListProgressProps,
  UploadListType,
  UploadLocale,
  UploadSemanticClassNames,
  UploadSemanticStyles,
} from '../interface'
import { DeleteOutlined, DownloadOutlined, EyeOutlined } from '@antdv-next/icons'
import { clsx } from '@v-c/util'
import useDelayState from '@v-c/util/dist/hooks/useDelayState'
import { getTransitionProps } from '@v-c/util/dist/utils/transition'
import { computed, defineComponent, onMounted, shallowRef, toRaw, Transition, watch } from 'vue'
import { getAttrStyleAndClass } from '../../_util/hooks'
import { isRenderable } from '../../_util/is'
import { cloneIfVNode } from '../../_util/vueNode'
import { devUseWarning, isDev } from '../../_util/warning'
import { useComponentBaseConfig } from '../../config-provider/context.ts'
import Progress from '../../progress'
import Tooltip from '../../tooltip'

export interface ListItemProps {
  prefixCls: string
  classes?: UploadSemanticClassNames
  styles?: UploadSemanticStyles
  locale: UploadLocale
  file: UploadFile
  items?: UploadFile[]
  listType?: UploadListType
  isImgUrl?: (file: UploadFile) => boolean
  showRemoveIcon?: boolean | ((file: UploadFile) => boolean)
  showDownloadIcon?: boolean | ((file: UploadFile) => boolean)
  showPreviewIcon?: boolean | ((file: UploadFile) => boolean)
  removeIcon?: any | ((file: UploadFile) => any)
  downloadIcon?: any | ((file: UploadFile) => any)
  previewIcon?: any | ((file: UploadFile) => any)
  extra?: any | ((file: UploadFile) => any)
  iconRender: (file: UploadFile) => any
  actionIconRender: (
    customIcon: any,
    callback: () => void,
    prefixCls: string,
    title?: string,
    acceptUploadDisabled?: boolean,
  ) => any
  itemRender?: ItemRender
  onPreview: (file: UploadFile, e?: MouseEvent | KeyboardEvent) => void
  hasPreview?: boolean
  onClose: (file: UploadFile) => void
  onDownload: (file: UploadFile) => void
  progress?: UploadListProgressProps
  /** The content comes from render functions of the user, which may read anything */
  customContent?: boolean
}

interface ListItemContentProps extends Omit<ListItemProps, 'customContent'> {
  /** Changes when the content has to render again although no other prop changed */
  version: number
}

const ListItemContent = defineComponent<
  ListItemContentProps,
  EmptyEmit,
  string,
  SlotsType<Record<string, never>>
>(
  (props) => {
    const mergedStatus = shallowRef(props.file.status)
    watch(
      () => props.file.status,
      (status) => {
        if (status !== 'removed') {
          mergedStatus.value = status
        }
      },
    )

    // Delay to show the progress bar
    const [showProgress, setShowProgress] = useDelayState(false)
    onMounted(() => {
      setShowProgress(true, { ms: 300 })
    })

    const { rootPrefixCls } = useComponentBaseConfig('upload')
    const listType = computed(() => props.listType ?? 'text')

    return () => {
      const rawProps = toRaw(props)
      const {
        prefixCls,
        file,
        items,
        classes,
        styles,
        locale,
        isImgUrl,
        showPreviewIcon,
        showRemoveIcon,
        showDownloadIcon,
        previewIcon: customPreviewIcon,
        removeIcon: customRemoveIcon,
        downloadIcon: customDownloadIcon,
        extra: customExtra,
        iconRender,
        actionIconRender,
        itemRender,
        onPreview,
        hasPreview,
        onDownload,
        onClose,
        progress: progressProps,
      } = rawProps

      const iconNode = iconRender(file)
      let icon = <div class={`${prefixCls}-icon`}>{iconNode}</div>

      if (listType.value.startsWith('picture')) {
        if (mergedStatus.value === 'uploading' || (!file.thumbUrl && !file.url)) {
          const uploadingClassName = clsx(`${prefixCls}-list-item-thumbnail`, {
            [`${prefixCls}-list-item-file`]: mergedStatus.value !== 'uploading',
          })
          icon = <div class={uploadingClassName}>{iconNode}</div>
        }
        else {
          const isImage = isImgUrl?.(file)
          const thumbnail = isImage
            ? (
                <img
                  src={file.thumbUrl || file.url}
                  alt={file.name}
                  class={`${prefixCls}-list-item-image`}
                  crossorigin={file.crossorigin}
                />
              )
            : iconNode
          const aClassName = clsx(`${prefixCls}-list-item-thumbnail`, {
            [`${prefixCls}-list-item-file`]: isImgUrl && !isImage,
          })
          icon = (
            <a
              class={aClassName}
              onClick={e => onPreview(file, e)}
              href={file.url || file.thumbUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {thumbnail}
            </a>
          )
        }
      }

      const listItemClassName = clsx(
        `${prefixCls}-list-item`,
        `${prefixCls}-list-item-${mergedStatus.value}`,
        classes?.item,
      )

      let linkProps = file.linkProps
      let invalidLinkProps = false
      if (typeof linkProps === 'string') {
        try {
          linkProps = JSON.parse(linkProps)
        }
        catch {
          linkProps = {}
          invalidLinkProps = true
        }
      }

      if (isDev) {
        const warning = devUseWarning('Upload')
        warning(
          !invalidLinkProps,
          'usage',
          '`linkProps` is not a valid JSON string. It will be ignored.',
        )
      }
      const { onClick: linkOnClick, ...restLinkProps } = linkProps || {}

      const removeIcon
        = (typeof showRemoveIcon === 'function'
          ? showRemoveIcon(file)
          : showRemoveIcon)
          ? actionIconRender(
              (typeof customRemoveIcon === 'function' ? customRemoveIcon(file) : customRemoveIcon) || (
                <DeleteOutlined />
              ),
              () => onClose(file),
              prefixCls,
              locale.removeFile,
              true,
            )
          : null

      const downloadIcon
        = (typeof showDownloadIcon === 'function' ? showDownloadIcon(file) : showDownloadIcon)
          && mergedStatus.value === 'done'
          ? actionIconRender(
              (typeof customDownloadIcon === 'function'
                ? customDownloadIcon(file)
                : customDownloadIcon) || <DownloadOutlined />,
              () => onDownload(file),
              prefixCls,
              locale.downloadFile,
            )
          : null

      const downloadOrDelete = listType.value !== 'picture-card' && listType.value !== 'picture-circle' && (
        <span
          key="download-delete"
          class={clsx(`${prefixCls}-list-item-actions`, { picture: listType.value === 'picture' })}
        >
          {downloadIcon}
          {removeIcon}
        </span>
      )

      const extraContent = typeof customExtra === 'function' ? customExtra(file) : customExtra
      const extra = isRenderable(extraContent) && (
        <span class={`${prefixCls}-list-item-extra`}>{extraContent}</span>
      )

      const listItemNameClass = clsx(`${prefixCls}-list-item-name`)
      // ant-design #58092: make the non-link file name keyboard-accessible.
      const onPreviewKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          if (!e.repeat) {
            onPreview(file, e)
          }
        }
      }
      // Without a preview handler the name is not interactive, so it must not
      // be exposed as a focusable button.
      const spanProps = hasPreview
        ? {
            role: 'button',
            tabindex: 0,
            onClick: (e: MouseEvent) => onPreview(file, e),
            onKeydown: onPreviewKeyDown,
          }
        : {}
      const fileName = file.url
        ? (
            <a
              key="view"
              target="_blank"
              rel="noopener noreferrer"
              class={listItemNameClass}
              title={file.name}
              {...restLinkProps}
              href={file.url}
              onClick={(e: MouseEvent) => {
                linkOnClick?.(e)
                if (!e.defaultPrevented) {
                  onPreview(file, e)
                }
              }}
            >
              {file.name}
              {extra}
            </a>
          )
        : (
            <span
              key="view"
              class={listItemNameClass}
              {...spanProps}
              title={file.name}
            >
              {file.name}
              {extra}
            </span>
          )

      const previewIcon
        = (typeof showPreviewIcon === 'function' ? showPreviewIcon(file) : showPreviewIcon)
          && (file.url || file.thumbUrl)
          ? (
              <a
                href={file.url || file.thumbUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={e => onPreview(file, e)}
                title={locale.previewFile}
                aria-label={locale.previewFile || undefined}
              >
                {typeof customPreviewIcon === 'function'
                  ? customPreviewIcon(file)
                  : cloneIfVNode(customPreviewIcon) || <EyeOutlined />}
              </a>
            )
          : null

      const pictureCardActions = (listType.value === 'picture-card' || listType.value === 'picture-circle')
        && mergedStatus.value !== 'uploading' && (
        <span class={`${prefixCls}-list-item-actions`}>
          {previewIcon}
          {mergedStatus.value === 'done' && downloadIcon}
          {removeIcon}
        </span>
      )

      const dom = (
        <div class={listItemClassName} style={styles?.item}>
          {icon}
          {fileName}
          {downloadOrDelete}
          {pictureCardActions}
          {showProgress.value && (
            <Transition
              {...getTransitionProps(`${rootPrefixCls.value}-fade`)}
              appear
            >
              {mergedStatus.value === 'uploading'
                ? (
                    <div class={`${prefixCls}-list-item-progress`}>
                      {'percent' in file
                        ? (
                            <Progress
                              type="line"
                              percent={file.percent}
                              aria-label={file['aria-label']}
                              aria-labelledby={file['aria-labelledby']}
                              {...progressProps}
                            />
                          )
                        : null}
                    </div>
                  )
                : null}
            </Transition>
          )}
        </div>
      )

      const message = typeof file.response === 'string'
        ? file.response
        : file.error?.statusText || file.error?.message || locale.uploadError
      const item = mergedStatus.value === 'error'
        ? (
            <Tooltip title={message} getPopupContainer={node => node.parentNode as HTMLElement}>
              {dom}
            </Tooltip>
          )
        : dom

      return itemRender
        ? itemRender(item, file, items ?? [], {
            download: () => onDownload(file),
            preview: () => onPreview(file),
            remove: () => onClose(file),
          })
        : item
    }
  },
  {
    name: 'UploadListItemContent',
    inheritAttrs: false,
  },
)

/** The fields of a file that its item shows. */
function getFileSnapshot(file: UploadFile) {
  return [
    file.name,
    file.url,
    file.thumbUrl,
    file.status,
    'percent' in file,
    file.percent,
    file.type,
    file.crossorigin,
    file.linkProps,
    file.response,
    file.error,
    file.error?.statusText,
    file.error?.message,
    file['aria-label'],
    file['aria-labelledby'],
  ]
}

/**
 * Vue updates every child of a TransitionGroup whenever the list renders, even if its props
 * are the same. So this only renders the container, and leaves out the content of files
 * that did not change.
 */
const ListItem = defineComponent<
  ListItemProps,
  EmptyEmit,
  string,
  SlotsType<Record<string, never>>
>(
  (props, { attrs }) => {
    let version = 0
    let prevSnapshot: unknown[] = []

    return () => {
      const { customContent, ...contentProps } = toRaw(props)
      const { file, prefixCls, itemRender, items } = contentProps

      // Files are often plain objects that are mutated in place, so compare their fields
      const snapshot = getFileSnapshot(file)
      if (
        customContent
        || (file.linkProps && typeof file.linkProps === 'object')
        || snapshot.some((value, index) => value !== prevSnapshot[index])
      ) {
        version += 1
      }
      prevSnapshot = snapshot

      const { className, style, restAttrs } = getAttrStyleAndClass(attrs)

      return (
        <div
          {...restAttrs}
          class={clsx(`${prefixCls}-list-item-container`, className)}
          style={style}
        >
          <ListItemContent
            {...contentProps}
            items={itemRender ? items : undefined}
            version={version}
          />
        </div>
      )
    }
  },
  {
    name: 'UploadListItem',
    inheritAttrs: false,
  },
)

export default ListItem
