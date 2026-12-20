/* eslint-env jest */
import { MENU_PERMS_PATTERN, validateMenuPerms } from '@/views/permission/components/menu/menuPerms'

function validate(value) {
  let error = null
  validateMenuPerms({}, value, (err) => { error = err || null })
  return error
}

describe('menuPerms', () => {
  it('allows empty directory perms and valid colon formats', () => {
    expect(validate('')).toBeNull()
    expect(validate(null)).toBeNull()
    expect(validate(undefined)).toBeNull()
    expect(validate(':permission:menu:add')).toBeNull()
    expect(validate(':device:bike:qr:binding')).toBeNull()
    expect(validate(':device:qr:binding')).toBeNull()
    expect(validate(':ops:faultMonitor:page')).toBeNull()
    expect(validate(':user:menu')).toBeNull()
  })

  it('rejects legacy path-style and invalid formats', () => {
    expect(validate('/netWorkDot/bikeStation')).toBeInstanceOf(Error)
    expect(validate('/finance/record')).toBeInstanceOf(Error)
    expect(validate(':single')).toBeInstanceOf(Error)
    expect(validate('menu:add')).toBeInstanceOf(Error)
    expect(validate(':a::b')).toBeInstanceOf(Error)
    expect(validate(' :permission:menu:add ')).toBeInstanceOf(Error)
  })

  it('pattern is exported and matches colon segments only', () => {
    expect(MENU_PERMS_PATTERN.test(':a:b')).toBe(true)
    expect(MENU_PERMS_PATTERN.test('/a/b')).toBe(false)
  })
})
