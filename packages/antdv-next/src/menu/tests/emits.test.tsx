import { describe, expect, it, vi } from 'vitest'
import Menu, { MenuItem, SubMenu } from '..'
import { mount } from '/@tests/utils'

describe('menu.emits', () => {
  describe('MenuItem', () => {
    it('emits click exactly once with MenuInfo in children mode', async () => {
      const onClick = vi.fn()
      const wrapper = mount(() => (
        <Menu mode="inline">
          <MenuItem key="item-1" onClick={onClick}>Option</MenuItem>
        </Menu>
      ))

      const item = wrapper.findComponent(MenuItem)
      await wrapper.find('li.ant-menu-item').trigger('click')

      const events = item.emitted('click')
      expect(events).toHaveLength(1)
      expect((events?.[0]?.[0] as any)?.key).toBe('item-1')
      expect(events?.[0]?.[0]).toHaveProperty('domEvent')
      expect(onClick).toHaveBeenCalledTimes(1)
    })

    it('emits keydown without activating on non-Enter keys', async () => {
      const wrapper = mount(() => (
        <Menu mode="inline">
          <MenuItem key="item-1">Option</MenuItem>
        </Menu>
      ))

      const item = wrapper.findComponent(MenuItem)
      await wrapper.find('li.ant-menu-item').trigger('keydown', { keyCode: 65 })

      expect(item.emitted('keyDown')).toHaveLength(1)
      expect(item.emitted('click')).toBeUndefined()
    })

    it('activates click on Enter keydown exactly once', async () => {
      const onClick = vi.fn()
      const wrapper = mount(() => (
        <Menu mode="inline">
          <MenuItem key="item-1" onClick={onClick}>Option</MenuItem>
        </Menu>
      ))

      const item = wrapper.findComponent(MenuItem)
      const li = wrapper.find('li.ant-menu-item')
      const enterEvent = new KeyboardEvent('keydown', { bubbles: true })
      Object.defineProperty(enterEvent, 'which', { value: 13 })
      li.element.dispatchEvent(enterEvent)

      expect(item.emitted('keyDown')).toHaveLength(1)
      expect(item.emitted('click')).toHaveLength(1)
      expect(onClick).toHaveBeenCalledTimes(1)
    })

    it('emits focus with the native event', async () => {
      const wrapper = mount(() => (
        <Menu mode="inline">
          <MenuItem key="item-1">Option</MenuItem>
        </Menu>
      ))

      const item = wrapper.findComponent(MenuItem)
      await wrapper.find('li.ant-menu-item').trigger('focus')

      const events = item.emitted('focus')
      expect(events).toHaveLength(1)
      expect(events?.[0]?.[0]).toBeInstanceOf(FocusEvent)
    })

    it('emits mouseenter and mouseleave with key info', async () => {
      const wrapper = mount(() => (
        <Menu mode="inline">
          <MenuItem key="item-1">Option</MenuItem>
        </Menu>
      ))

      const item = wrapper.findComponent(MenuItem)
      const li = wrapper.find('li.ant-menu-item')
      await li.trigger('mouseenter')
      await li.trigger('mouseleave')

      const enterEvents = item.emitted('mouseEnter')
      const leaveEvents = item.emitted('mouseLeave')
      expect(enterEvents).toHaveLength(1)
      expect(leaveEvents).toHaveLength(1)
      expect((enterEvents?.[0]?.[0] as any)?.key).toBe('item-1')
      expect(enterEvents?.[0]?.[0]).toHaveProperty('domEvent')
    })
  })

  describe('SubMenu', () => {
    it('emits titleClick exactly once with title info', async () => {
      const onTitleClick = vi.fn()
      const wrapper = mount(() => (
        <Menu mode="inline">
          <SubMenu key="sub-1" title="Sub" onTitleClick={onTitleClick}>
            <MenuItem key="child">Child</MenuItem>
          </SubMenu>
        </Menu>
      ))

      await wrapper.find('.ant-menu-submenu-title').trigger('click')

      const sub = wrapper.findComponent(SubMenu)
      const events = sub.emitted('titleClick')
      expect(events).toHaveLength(1)
      expect((events?.[0]?.[0] as any)?.key).toBe('sub-1')
      expect(events?.[0]?.[0]).toHaveProperty('domEvent')
      expect(onTitleClick).toHaveBeenCalledTimes(1)
    })

    it('declares all public emits', () => {
      const subMenuEmits = (SubMenu as any).emits as string[]
      const menuItemEmits = (MenuItem as any).emits as string[]
      expect(subMenuEmits).toContain('titleClick')
      expect(subMenuEmits).toContain('titleMouseEnter')
      expect(subMenuEmits).toContain('titleMouseLeave')
      expect(subMenuEmits).toContain('click')
      expect(subMenuEmits).toContain('mouseEnter')
      expect(subMenuEmits).toContain('mouseLeave')
      expect(menuItemEmits).toContain('click')
      expect(menuItemEmits).toContain('mouseEnter')
      expect(menuItemEmits).toContain('mouseLeave')
      expect(menuItemEmits).toContain('keyDown')
      expect(menuItemEmits).toContain('focus')
    })

    it('emits mouseenter and mouseleave on the submenu root', async () => {
      const wrapper = mount(() => (
        <Menu mode="inline">
          <SubMenu key="sub-1" title="Sub">
            <MenuItem key="child">Child</MenuItem>
          </SubMenu>
        </Menu>
      ))

      const li = wrapper.find('li.ant-menu-submenu')
      await li.trigger('mouseenter')
      await li.trigger('mouseleave')

      const sub = wrapper.findComponent(SubMenu)
      const enterEvents = sub.emitted('mouseEnter')
      const leaveEvents = sub.emitted('mouseLeave')
      expect(enterEvents).toHaveLength(1)
      expect(leaveEvents).toHaveLength(1)
      expect((enterEvents?.[0]?.[0] as any)?.key).toBe('sub-1')
    })

    it('emits click once when a child item is clicked', async () => {
      const onClick = vi.fn()
      const wrapper = mount(() => (
        <Menu mode="inline" defaultOpenKeys={['sub-1']}>
          <SubMenu key="sub-1" title="Sub" onClick={onClick}>
            <MenuItem key="child">Child</MenuItem>
          </SubMenu>
        </Menu>
      ))

      const sub = wrapper.findComponent(SubMenu)
      await sub.find('li.ant-menu-item').trigger('click')

      const events = sub.emitted('click')
      expect(events).toHaveLength(1)
      expect((events?.[0]?.[0] as any)?.key).toBe('child')
      expect(onClick).toHaveBeenCalledTimes(1)
    })

    it('keeps items mode handlers working through the same emits', async () => {
      const onChildClick = vi.fn()
      const onSubClick = vi.fn()
      const onTitleClick = vi.fn()
      const wrapper = mount(Menu, {
        props: {
          mode: 'inline',
          defaultOpenKeys: ['sub-1'],
          items: [
            {
              key: 'sub-1',
              label: 'Sub',
              onClick: onSubClick,
              onTitleClick,
              children: [{ key: 'child', label: 'Child', onClick: onChildClick }],
            },
          ],
        },
      })

      await wrapper.find('.ant-menu-submenu-title').trigger('click')
      await wrapper.find('li.ant-menu-item').trigger('click')

      expect(onTitleClick).toHaveBeenCalledTimes(1)
      expect((onTitleClick.mock.calls[0]?.[0] as any)?.key).toBe('sub-1')
      expect(onChildClick).toHaveBeenCalledTimes(1)
      expect((onChildClick.mock.calls[0]?.[0] as any)?.key).toBe('child')
      expect(onSubClick).toHaveBeenCalledTimes(1)
      expect((onSubClick.mock.calls[0]?.[0] as any)?.key).toBe('child')
    })
  })
})
