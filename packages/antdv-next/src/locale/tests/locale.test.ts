import { describe, expect, it } from 'vitest'
import arEG from '../ar_EG'
import azAZ from '../az_AZ'
import bnBD from '../bn_BD'
import csCZ from '../cs_CZ'
import esUS from '../es_US'
import hiIN from '../hi_IN'
import idID from '../id_ID'
import koKR from '../ko_KR'
import msMY from '../ms_MY'
import neNP from '../ne_NP'
import ptBR from '../pt_BR'
import ruRU from '../ru_RU'
import trTR from '../tr_TR'
import zhTW from '../zh_TW'

describe('locale es_US', () => {
  it('should extend es_ES and override locale codes for picker', () => {
    expect(esUS.locale).toBe('es-us')
    expect(esUS.global?.placeholder).toBe('Seleccione')
    expect(esUS.DatePicker?.lang.locale).toBe('en_US')
    expect(esUS.Calendar?.lang.locale).toBe('en_US')
    expect(esUS.Table?.filterTitle).toBe('Filtrar menú')
  })
})

// https://github.com/ant-design/ant-design/pull/60318
describe('locale az_AZ', () => {
  it('describes the selection actions of Table and Transfer', () => {
    expect(azAZ.Table?.selectInvert).toBe('Cari səhifədə seçimi tərsinə çevir')
    expect(azAZ.Table?.selectNone).toBe('Bütün seçimləri ləğv et')
    expect(azAZ.Transfer?.selectInvert).toBe('Cari səhifədə seçimi tərsinə çevir')
    expect(azAZ.Transfer?.deselectAll).toBe('Bütün seçimləri ləğv et')
    expect(azAZ.Transfer?.removeCurrent).toBe('Cari səhifədəki elementləri sil')
    expect(azAZ.Transfer?.removeAll).toBe('Bütün elementləri sil')
  })
})

// https://github.com/ant-design/ant-design/pull/60100
describe('locale bn_BD', () => {
  it('provides Bengali clear and OTP cell labels', () => {
    expect(bnBD.global?.clear).toBe('পরিষ্কার করুন')
    expect(bnBD.Input?.otpCell).toBe('${total}টি অক্ষরের মধ্যে ${index} নম্বর অক্ষর')
  })
})

describe('locale zh_TW', () => {
  it('uses Taiwan terminology for picker controls', () => {
    expect(zhTW.DatePicker?.lang.ok).toBe('確定')
    expect(zhTW.ColorPicker?.gradientColor).toBe('漸層色')
  })
})

// https://github.com/ant-design/ant-design/pull/60084
// https://github.com/ant-design/ant-design/pull/60115
describe('locale hi_IN', () => {
  it('uses corrected Hindi translations', () => {
    expect(hiIN.Table?.filterTitle).toBe('फ़िल्टर मेनू')
    expect(hiIN.Table?.filterConfirm).toBe('ठीक है')
    expect(hiIN.Table?.selectInvert).toBe('वर्तमान पृष्ठ का चयन उलटें')
    expect(hiIN.Table?.sortTitle).toBe('क्रमबद्ध करें')
    expect(hiIN.Tour?.Next).toBe('अगला')
    expect(hiIN.Modal?.okText).toBe('ठीक है')
    expect(hiIN.Modal?.cancelText).toBe('रद्द करें')
    expect(hiIN.Modal?.justOkText).toBe('ठीक है')
    expect(hiIN.Popconfirm?.okText).toBe('ठीक है')
    expect(hiIN.Popconfirm?.cancelText).toBe('रद्द करें')
    expect(hiIN.Transfer?.itemUnit).toBe('आइटम')
    expect(hiIN.Transfer?.itemsUnit).toBe('आइटम')
    expect(hiIN.Transfer?.remove).toBe('हटाएं')
    expect(hiIN.Transfer?.selectInvert).toBe('वर्तमान पृष्ठ का चयन उलटें')
    expect((hiIN as any).Text?.copy).toBe('कॉपी करें')
    expect((hiIN as any).Text?.expand).toBe('विस्तार करें')
    expect((hiIN as any).Text?.collapse).toBe('संक्षिप्त करें')
    expect((hiIN as any).ColorPicker?.gradientColor).toBe('ग्रेडिएंट रंग')
  })
})

describe('locale id_ID', () => {
  it('uses natural Indonesian wording for collapse and validation messages', () => {
    expect(idID.Table?.filterReset).toBe('Atur ulang')
    expect(idID.Table?.collapse).toBe('Ciutkan baris')
    expect(idID.Table?.collapseAll).toBe('Ciutkan semua baris')
    expect((idID as any).Text?.collapse).toBe('Ciutkan')

    const messages = idID.Form?.defaultValidateMessages as any
    expect(messages.required).toBe('Silakan masukkan ${label}')
    expect(messages.date.format).toBe('Format tanggal ${label} tidak valid')
  })
})

// https://github.com/ant-design/ant-design/pull/59499
describe('locale ne_NP', () => {
  it('uses the Nepali Pagination locale instead of en_US fallback', () => {
    expect(neNP.Pagination?.prev_page).toBe('अघिल्लो पृष्ठ')
    expect(neNP.Pagination?.next_page).toBe('अर्को पृष्ठ')
    expect(neNP.Pagination?.page_size).toBe('पृष्ठ आकार')
  })
})

// https://github.com/ant-design/ant-design/pull/59787
describe('locale cs_CZ', () => {
  it('uses improved Czech translations', () => {
    expect(csCZ.global?.clear).toBe('Vymazat')
    expect(csCZ.Transfer?.selectCurrent).toBe('Vybrat aktuální stránku')
    expect(csCZ.Transfer?.deselectAll).toBe('Zrušit výběr všech')
    expect((csCZ as any).Text?.collapse).toBe('Sbalit')

    expect(csCZ.Input?.otpCell).toBe('Znak ${index} z ${total}')
  })
})

// https://github.com/ant-design/ant-design/pull/59978
// https://github.com/ant-design/ant-design/pull/59982
describe('locale ko_KR', () => {
  it('provides Korean clear and OTP cell labels', () => {
    expect(koKR.global?.clear).toBe('지우기')
    expect(koKR.Input?.otpCell).toBe('${total}자 중 ${index}번째 문자')
  })

  it('uses natural word order and particles in form validation messages', () => {
    const messages = koKR.Form?.defaultValidateMessages as any
    expect(messages.required).toBe('${label}을(를) 입력해 주세요')
    expect(messages.types.email).toBe('${label}은(는) 유효한 ${type}이(가) 아닙니다')
    expect(messages.string.range).toBe('${label}은(는) ${min}~${max}자 사이여야 합니다')
    expect(messages.array.len).toBe('${label}은(는) ${len}개여야 합니다')
    expect(messages.pattern.mismatch).toBe('${label}이(가) ${pattern} 패턴과 일치하지 않습니다')
  })
})

// https://github.com/ant-design/ant-design/pull/60002
describe('locale pt_BR', () => {
  it('provides Portuguese clear and OTP cell labels', () => {
    expect(ptBR.global?.clear).toBe('Limpar')
    expect(ptBR.Input?.otpCell).toBe('Caractere ${index} de ${total}')
  })

  it('fixes typos in Transfer and form validation messages', () => {
    expect(ptBR.Transfer?.itemsUnit).toBe('itens')
    const messages = ptBR.Form?.defaultValidateMessages as any
    expect(messages.enum).toBe('${label} deve ser um dos seguintes: [${enum}]')
    expect(messages.whitespace).toBe('${label} não pode ser um caractere vazio')
    expect(messages.date.format).toBe('O formato de data ${label} é inválido')
    expect(messages.number.len).toBe('${label} deve ser igual a ${len}')
  })
})

describe('locale ms_MY', () => {
  it('should include the field label in string and number range messages', () => {
    const messages = msMY.Form!.defaultValidateMessages!
    expect(messages.string!.min).toBe('${label} mesti sekurang-kurangnya ${min} aksara')
    expect(messages.string!.max).toBe('${label} tidak boleh melebihi ${max} aksara')
    expect(messages.number!.min).toBe('${label} mesti sekurang-kurangnya ${min}')
    expect(messages.number!.max).toBe('${label} tidak boleh melebihi ${max}')
  })

  it('should translate ColorPicker transparent as transparent', () => {
    expect(msMY.ColorPicker?.transparent).toBe('Lut sinar')
  })
})

// https://github.com/ant-design/ant-design/pull/60237
describe('locale tr_TR', () => {
  it('describes Table and Transfer actions without implying data removal', () => {
    expect(trTR.Table?.selectNone).toBe('Seçimi kaldır')
    expect(trTR.Transfer?.removeCurrent).toBe('Bu sayfadaki öğeleri kaldır')
  })
})

// https://github.com/ant-design/ant-design/pull/60258
describe('locale ar_EG', () => {
  it('uses the right wording for sorting and Typography actions', () => {
    expect(arEG.Table?.sortTitle).toBe('الفرز')
    expect(arEG.Table?.triggerDesc).toBe('انقر للفرز تنازليًا')
    expect(arEG.Table?.triggerAsc).toBe('انقر للفرز تصاعديًا')
    expect(arEG.Table?.cancelSort).toBe('انقر لإلغاء الفرز')
    expect((arEG as any).Text?.copied).toBe('تم النسخ')
    expect((arEG as any).Text?.expand).toBe('توسيع')
  })

  it('uses the right word order in form validation messages', () => {
    const messages = arEG.Form?.defaultValidateMessages as any
    expect(messages.date.format).toBe('تنسيق التاريخ في ${label} غير صحيح')
    expect(messages.string.len).toBe('يجب أن يكون ${label} ${len} أحرف')
    expect(messages.string.min).toBe('يجب أن يكون ${label} ${min} أحرف على الأقل')
    expect(messages.string.max).toBe('يجب ألا يزيد ${label} عن ${max} أحرف')
    expect(messages.string.range).toBe('يجب أن يكون ${label} بين ${min} و${max} أحرف')
    expect(messages.number.len).toBe('${label} يجب أن يساوي ${len}')
    expect(messages.number.min).toBe('الحد الأدنى لـ${label} هو ${min}')
    expect(messages.number.max).toBe('الحد الأقصى لـ${label} هو ${max}')
    expect(messages.number.range).toBe('يجب أن يكون ${label} بين ${min} و${max}')
  })
})

// https://github.com/ant-design/ant-design/pull/60312
describe('locale ar_EG table selection', () => {
  it('describes the selection actions instead of clearing data', () => {
    expect(arEG.Table?.selectInvert).toBe('عكس التحديد في الصفحة الحالية')
    expect(arEG.Table?.selectNone).toBe('إلغاء تحديد كافة البيانات')
    expect(arEG.Upload?.uploadError).toBe('مشكلة في الرفع')
  })
})

// https://github.com/ant-design/ant-design/pull/60425
describe('locale ru_RU form validation', () => {
  it('uses messages that agree with any field label', () => {
    expect(ruRU.global?.placeholder).toBe('Пожалуйста, выберите')

    const messages = ruRU.Form?.defaultValidateMessages as any
    expect(messages.enum).toBe('Значение поля ${label} должно быть одним из [${enum}]')
    expect(messages.date.format).toBe('Неверный формат даты в поле ${label}')
    expect(messages.date.parse).toBe('Значение поля ${label} не может быть преобразовано в дату')
    expect(messages.string.len).toBe('Количество символов в поле ${label} должно быть равно ${len}')
    expect(messages.string.min).toBe('Количество символов в поле ${label} должно быть не меньше ${min}')
    expect(messages.string.max).toBe('Количество символов в поле ${label} должно быть не больше ${max}')
    expect(messages.string.range).toBe('Количество символов в поле ${label} должно быть от ${min} до ${max}')
    expect(messages.number.len).toBe('Значение поля ${label} должно быть равно ${len}')
    expect(messages.number.min).toBe('Значение поля ${label} должно быть не меньше ${min}')
    expect(messages.number.max).toBe('Значение поля ${label} должно быть не больше ${max}')
    expect(messages.number.range).toBe('Значение поля ${label} должно быть от ${min} до ${max}')
  })
})
