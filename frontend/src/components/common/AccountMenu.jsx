import { useEffect, useRef, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { ArrowRight, CalendarCheck, ClipboardList, DoorOpen, LayoutDashboard, ListPlus, Package, Tractor, UserRound } from 'lucide-react'
import { useAuth } from '../../context/AuthContext.jsx'

function AccountMenuLink({ to, icon: Icon, children, onNavigate }) {
  return (
    <NavLink className={({ isActive }) => `account-menu-link${isActive ? ' is-active' : ''}`} role="menuitem" to={to} onClick={onNavigate}>
      <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
      <span>{children}</span>
      <ArrowRight className="account-menu-arrow" size={14} aria-hidden="true" />
    </NavLink>
  )
}

function AccountMenu() {
  const { isAuthenticated, hasRole, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const isAdmin = hasRole('ADMIN')

  useEffect(() => {
    if (!open) return undefined

    menuRef.current?.querySelector('[role="menuitem"]')?.focus()

    function handlePointerDown(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
        return
      }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
      const items = [...(menuRef.current?.querySelectorAll('[role="menuitem"]') || [])]
      if (!items.length) return
      event.preventDefault()
      const current = items.indexOf(document.activeElement)
      const nextIndex = event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? items.length - 1
          : (current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
      items[nextIndex].focus()
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  function closeMenu() {
    setOpen(false)
  }

  function handleLogout() {
    closeMenu()
    logout()
  }

  return (
    <div className="account-menu" ref={rootRef} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
    }}>
      <button
        ref={triggerRef}
        className={`account-menu-trigger${open ? ' is-open' : ''}`}
        type="button"
        aria-label="Open account menu"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="smart-chc-account-menu"
        onClick={() => setOpen((current) => !current)}
      >
        <span className="account-menu-avatar"><UserRound size={19} strokeWidth={1.8} aria-hidden="true" /></span>
        <span className="account-menu-trigger-label">Account</span>
      </button>

      {open && <div className="account-menu-popover" id="smart-chc-account-menu" role="menu" aria-label="Account options" ref={menuRef}>
        {isAuthenticated ? <>
          <div className="account-menu-group" role="group" aria-label="Rentals">
            <p className="account-menu-heading" aria-hidden="true">Rentals</p>
            <AccountMenuLink to="/my-rentals" icon={Tractor} onNavigate={closeMenu}>My Rentals</AccountMenuLink>
            <AccountMenuLink to="/my-rental-requests" icon={CalendarCheck} onNavigate={closeMenu}>My Rental Requests</AccountMenuLink>
          </div>
          <div className="account-menu-group" role="group" aria-label="Equipment management">
            <p className="account-menu-heading" aria-hidden="true">Equipment management</p>
            <AccountMenuLink to="/list-equipment" icon={ListPlus} onNavigate={closeMenu}>List equipment</AccountMenuLink>
            <AccountMenuLink to="/my-listings" icon={Package} onNavigate={closeMenu}>My Listings</AccountMenuLink>
            <AccountMenuLink to="/incoming-rental-requests" icon={ClipboardList} onNavigate={closeMenu}>Incoming Rental Requests</AccountMenuLink>
          </div>
          {isAdmin && <div className="account-menu-group" role="group" aria-label="Admin">
            <p className="account-menu-heading" aria-hidden="true">Admin</p>
            <AccountMenuLink to="/admin" icon={LayoutDashboard} onNavigate={closeMenu}>Admin Dashboard</AccountMenuLink>
          </div>}
          <div className="account-menu-group account-menu-group-account" role="group" aria-label="Account">
            <p className="account-menu-heading" aria-hidden="true">Account</p>
            <button className="account-menu-link account-menu-logout" type="button" role="menuitem" onClick={handleLogout}>
              <DoorOpen size={17} strokeWidth={1.8} aria-hidden="true" /><span>Log out</span>
            </button>
          </div>
        </> : <div className="account-menu-group" role="group" aria-label="Account">
          <p className="account-menu-heading" aria-hidden="true">Account</p>
          <AccountMenuLink to="/login" icon={DoorOpen} onNavigate={closeMenu}>Log in</AccountMenuLink>
          <AccountMenuLink to="/register" icon={UserRound} onNavigate={closeMenu}>Create an account</AccountMenuLink>
        </div>}
      </div>}
    </div>
  )
}

export default AccountMenu
