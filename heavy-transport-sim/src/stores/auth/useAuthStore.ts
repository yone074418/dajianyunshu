import { create } from 'zustand'
import type { AuthStore, User, UserRole } from '../../types/auth'
import {
  signInWithEmailPassword,
  getCurrentProfile,
  signOutSession,
} from '../../features/auth/authSession'
import { hasSupabaseEnv } from '../../services/supabase/client'

const MOCK_USERS: Record<string, { password: string; user: User }> = {
  'student@test.com': {
    password: 'password123',
    user: {
      id: 'student-1',
      email: 'student@test.com',
      role: 'student',
      name: '测试学生',
    },
  },
  'teacher@test.com': {
    password: 'password123',
    user: {
      id: 'teacher-1',
      email: 'teacher@test.com',
      role: 'teacher',
      name: '测试教师',
    },
  },
}

function getInitialUser(): User | null {
  if (typeof sessionStorage === 'undefined') {
    return null
  }

  try {
    const savedUser = sessionStorage.getItem('auth_user')
    return savedUser ? (JSON.parse(savedUser) as User) : null
  } catch {
    sessionStorage.removeItem('auth_user')
    return null
  }
}

const initialUser = getInitialUser()

export const useAuthStore = create<AuthStore>((set) => ({
  user: initialUser,
  isAuthenticated: Boolean(initialUser),
  isLoading: false,
  error: null,

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null })

    if (hasSupabaseEnv()) {
      try {
        const result = await signInWithEmailPassword(email, password)

        if (result.error || !result.profile) {
          set({
            isLoading: false,
            error: result.error ?? '登录失败',
          })
          return
        }

        const user: User = {
          id: result.profile.id,
          email,
          role: result.profile.role,
          name: result.profile.displayName,
        }

        set({
          user,
          isAuthenticated: true,
          isLoading: false,
          error: null,
        })
        return
      } catch {
        set({
          isLoading: false,
          error: '网络错误，请检查连接后重试',
        })
        return
      }
    }

    // Mock fallback
    await new Promise((resolve) => setTimeout(resolve, 500))
    const mockUser = MOCK_USERS[email]

    if (!mockUser || mockUser.password !== password) {
      set({
        isLoading: false,
        error: '邮箱或密码错误',
      })
      return
    }

    set({
      user: mockUser.user,
      isAuthenticated: true,
      isLoading: false,
      error: null,
    })
  },

  logout: async () => {
    set({ isLoading: true })

    if (hasSupabaseEnv()) {
      try {
        await signOutSession()
      } catch {
        // ignore logout errors
      }
    } else {
      await new Promise((resolve) => setTimeout(resolve, 300))
    }

    set({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
    })
  },

  checkSession: async () => {
    set({ isLoading: true })

    if (hasSupabaseEnv()) {
      try {
        const profile = await getCurrentProfile()

        if (profile) {
          const user: User = {
            id: profile.id,
            email: '',
            role: profile.role,
            name: profile.displayName,
          }

          set({
            user,
            isAuthenticated: true,
            isLoading: false,
          })
          return
        }
      } catch {
        // fall through to clear session
      }

      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      })
      return
    }

    // Mock fallback
    await new Promise((resolve) => setTimeout(resolve, 200))
    const savedUser = sessionStorage.getItem('auth_user')
    if (savedUser) {
      try {
        const user = JSON.parse(savedUser) as User
        set({
          user,
          isAuthenticated: true,
          isLoading: false,
        })
      } catch {
        sessionStorage.removeItem('auth_user')
        set({
          user: null,
          isAuthenticated: false,
          isLoading: false,
        })
      }
    } else {
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      })
    }
  },

  clearError: () => {
    set({ error: null })
  },
}))

useAuthStore.subscribe((state) => {
  if (state.user) {
    sessionStorage.setItem('auth_user', JSON.stringify(state.user))
  } else {
    sessionStorage.removeItem('auth_user')
  }
})

export function getRequiredRole(pathname: string): UserRole | null {
  if (pathname.startsWith('/teacher')) {
    return 'teacher'
  }
  if (pathname.startsWith('/student')) {
    return 'student'
  }
  return null
}

export function hasRequiredRole(
  userRole: UserRole,
  requiredRole: UserRole | null,
): boolean {
  if (!requiredRole) {
    return true
  }
  if (userRole === 'admin') {
    return true
  }
  return userRole === requiredRole
}
