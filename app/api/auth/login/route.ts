import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { SignJWT } from 'jose'

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'segitec-stock-secret-key-change-in-production'
)

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email et mot de passe requis' },
        { status: 400 }
      )
    }

    const supabase = await createClient()

    // Query user and verify password
    const { data: user, error } = await supabase
      .from('users')
      .select('id, nom_complet, email, role, actif, password_hash')
      .eq('email', email.toLowerCase())
      .single()

    if (error || !user) {
      return NextResponse.json(
        { error: 'Email ou mot de passe incorrect' },
        { status: 401 }
      )
    }

    if (!user.actif) {
      return NextResponse.json(
        { error: 'Ce compte a été désactivé' },
        { status: 401 }
      )
    }

    // Verify password using database function
    const { data: passwordMatch, error: verifyError } = await supabase
      .rpc('verify_password', {
        password_input: password,
        password_hash: user.password_hash
      })

    if (verifyError || !passwordMatch) {
      return NextResponse.json(
        { error: 'Email ou mot de passe incorrect' },
        { status: 401 }
      )
    }

    // Create JWT token
    const token = await new SignJWT({
      userId: user.id,
      email: user.email,
      role: user.role,
      nom_complet: user.nom_complet
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('7d')
      .sign(JWT_SECRET)

    // Create response with Set-Cookie header
    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        nom_complet: user.nom_complet,
        email: user.email,
        role: user.role
      }
    })

    // Set cookie using response headers (more reliable)
    response.cookies.set('session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/'
    })

    return response
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      { error: 'Erreur de connexion' },
      { status: 500 }
    )
  }
}
