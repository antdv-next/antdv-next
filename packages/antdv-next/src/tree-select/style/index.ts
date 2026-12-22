import type { Ref } from 'vue'
import type {
  AliasToken,
  CSSUtil,
  FullToken,
  GenerateStyle,
  GetDefaultToken,
} from '../../theme/internal'
import type { TreeSharedToken } from '../../tree/style'
import { unit } from '@antdv-next/cssinjs'
import { getStyle as getCheckboxStyle } from '../../checkbox/style'
import { genStyleHooks, mergeToken } from '../../theme/internal'
import { genTreeStyle, initComponentToken } from '../../tree/style'

export interface ComponentToken extends TreeSharedToken {}

interface TreeSelectToken extends FullToken<'TreeSelect'> {
  treePrefixCls: string
}

// =============================== Base ===============================
const genBaseStyle: GenerateStyle<TreeSelectToken> = (token) => {
  const { componentCls, treePrefixCls, colorBgElevated } = token
  const treeCls = `.${treePrefixCls}`

  return [
    // ======================================================
    // ==                     Dropdown                     ==
    // ======================================================
    {
      [`${componentCls}-dropdown`]: [
        {
          padding: `${unit(token.paddingXS)} ${unit(token.calc(token.paddingXS).div(2).equal())}`,
        },

        // ====================== Tree ======================
        genTreeStyle(
          treePrefixCls,
          mergeToken<AliasToken & TreeSharedToken & CSSUtil>(token, {
            colorBgContainer: colorBgElevated,
          }),
          false, // No need style of directory tree
        ),
        {
          [treeCls]: {
            borderRadius: 0,
            [`${treeCls}-list-holder-inner`]: {
              alignItems: 'stretch',

              [`${treeCls}-treenode`]: {
                [`${treeCls}-node-content-wrapper`]: {
                  flex: 'auto',
                },
              },
            },
          },
        },

        // ==================== Checkbox ====================
        getCheckboxStyle(`${treePrefixCls}-checkbox`, token),

        // ====================== RTL =======================
        {
          '&-rtl': {
            direction: 'rtl',

            [`${treeCls}-switcher${treeCls}-switcher_close`]: {
              [`${treeCls}-switcher-icon svg`]: {
                transform: 'rotate(90deg)',
              },
            },
          },
        },
      ],
    },
  ]
}

export const prepareComponentToken: GetDefaultToken<'TreeSelect'> = initComponentToken

// ============================== Export ==============================
export default function useTreeSelectStyle(
  prefixCls: Ref<string>,
  treePrefixCls: Ref<string>,
  rootCls: Ref<string>,
) {
  // One hook per instance on purpose: the style reads `treePrefixCls`, which is not
  // part of what a shared hook uses to recognize a generated style and which can
  // change while the component is mounted.
  return genStyleHooks(
    'TreeSelect',
    (token) => {
      const treeSelectToken = mergeToken<TreeSelectToken>(token, { treePrefixCls: treePrefixCls.value })
      return genBaseStyle(treeSelectToken)
    },
    initComponentToken,
    {
      resetFont: false,
    },
  )(prefixCls, rootCls)
}
