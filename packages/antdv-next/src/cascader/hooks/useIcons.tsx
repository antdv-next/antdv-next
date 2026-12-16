import { LeftOutlined, LoadingOutlined, RightOutlined } from '@antdv-next/icons'
import { reusableNode } from '../../_util/vueNode'

const defaultLoadingIcon = <LoadingOutlined spin />
const defaultExpandIcon = <RightOutlined />
const defaultRtlExpandIcon = <LeftOutlined />

export interface UseIconsOptions {
  isRtl: boolean
  expandIcon: any | undefined
  loadingIcon: any | undefined
  contextExpandIcon: any | undefined
  contextLoadingIcon: any | undefined
}

export default function useIcons({
  contextExpandIcon,
  contextLoadingIcon,
  expandIcon,
  loadingIcon,
  isRtl,
}: UseIconsOptions) {
  return {
    expandIcon: reusableNode(expandIcon ?? contextExpandIcon ?? (isRtl ? defaultRtlExpandIcon : defaultExpandIcon)),
    loadingIcon: reusableNode(loadingIcon ?? contextLoadingIcon ?? defaultLoadingIcon),
  }
}
