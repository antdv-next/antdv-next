import { describe, expect, it } from 'vitest'
import arEG from '../ar_EG'

// https://github.com/ant-design/ant-design/pull/60439
describe('locale ar_EG current page selection', () => {
  it('says that the Table selection only covers the current page', () => {
    expect(arEG.Table?.selectAll).toBe('تحديد صفوف الصفحة الحالية')
    expect(arEG.Table?.selectInvert).toBe('عكس التحديد في الصفحة الحالية')
    expect(arEG.Table?.selectionAll).toBe('حدد جميع البيانات')
  })

  it('acts on the items of the current page in Transfer, not on the page', () => {
    expect(arEG.Transfer?.selectCurrent).toBe('تحديد عناصر الصفحة الحالية')
    expect(arEG.Transfer?.removeCurrent).toBe('إزالة عناصر الصفحة الحالية')
    expect(arEG.Transfer?.selectInvert).toBe('عكس التحديد في الصفحة الحالية')
  })
})
