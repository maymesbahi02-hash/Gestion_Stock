import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { jwtVerify } from 'jose'
import { createClient } from '@/lib/supabase/server'
import type { UserRole } from '@/lib/types'

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'segitec-stock-secret-key-change-in-production'
)

export async function POST(request: NextRequest) {
  try {
    // Verify admin authentication
    const cookieStore = await cookies()
    const sessionCookie = cookieStore.get('session')?.value

    if (!sessionCookie) {
      return NextResponse.json(
        { error: 'Non authentifié' },
        { status: 401 }
      )
    }

    // Verify JWT and check admin role
    const { payload } = await jwtVerify(sessionCookie, JWT_SECRET)
    const sessionData = payload as { userId: string; role: string }

    if (sessionData.role !== 'admin') {
      return NextResponse.json(
        { error: 'Accès non autorisé. Seuls les administrateurs peuvent créer des utilisateurs.' },
        { status: 403 }
      )
    }

    // Parse request body
    const body = await request.json()
    const { nom_complet, email, password, role } = body as {
      nom_complet: string
      email: string
      password: string
      role: UserRole
    }

    // Validate required fields
    if (!nom_complet || !email || !password || !role) {
      return NextResponse.json(
        { error: 'Tous les champs sont requis' },
        { status: 400 }
      )
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Format d\'email invalide' },
        { status: 400 }
      )
    }

    // Validate password length
    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Le mot de passe doit contenir au moins 6 caractères' },
        { status: 400 }
      )
    }

    // Validate role
    const validRoles: UserRole[] = ['operateur', 'responsable', 'admin']
    if (!validRoles.includes(role)) {
      return NextResponse.json(
        { error: 'Rôle invalide' },
        { status: 400 }
      )
    }

    const supabase = await createClient()

    // Check if email already exists
    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .single()

    if (existingUser) {
      return NextResponse.json(
        { error: 'Un utilisateur avec cet email existe déjà' },
        { status: 409 }
      )
    }

    // Insert new user with hashed password using PostgreSQL crypt function
    const { data: newUser, error: insertError } = await supabase.rpc('create_user_with_password', {
      p_nom_complet: nom_complet,
      p_email: email,
      p_password: password,
      p_role: role
    })

    if (insertError) {
      console.error('Error creating user:', insertError)
      return NextResponse.json(
        { error: 'Erreur lors de la création de l\'utilisateur' },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { 
        success: true, 
        message: 'Utilisateur créé avec succès',
        user: newUser
      },
      { status: 201 }
    )

  } catch (error) {
    console.error('Create user error:', error)
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    )
  }
}
