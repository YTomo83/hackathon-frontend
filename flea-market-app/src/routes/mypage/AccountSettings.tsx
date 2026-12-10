import { useState, type FormEvent } from 'react'
import { ProfileUpdateError, type AppUser, type ProfileChanges, type ProfileErrors } from '../../api/users'
import { useAuth } from '../../auth/authContext'
import { BackLink } from '../../components/Storefront/BackLink'
import { Icon } from '../../components/Storefront/Icon'
import { paths } from '../paths'
import './mypage.css'

const nicknameLimit = 30
const bioLimit = 500

function ProfileForm({ user }: { user: AppUser }) {
  const { saveProfile, savingProfile } = useAuth()
  const [draft, setDraft] = useState<Partial<Record<keyof ProfileChanges, string>>>({})
  const [errors, setErrors] = useState<ProfileErrors>({})
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')

  const currentNickname = user.nickname ?? ''
  const currentBio = user.bio ?? ''
  const nickname = draft.nickname ?? currentNickname
  const bio = draft.bio ?? currentBio
  const changed = nickname !== currentNickname || bio !== currentBio

  function edit(field: keyof ProfileChanges, value: string) {
    setDraft((previous) => ({ ...previous, [field]: value }))
    setErrors((previous) => ({ ...previous, [field]: undefined }))
    setError('')
    setStatus('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (savingProfile || !changed) return
    setError('')
    setStatus('')

    const nextNickname = nickname.trim()
    const nextBio = bio.trim()
    const nextErrors: ProfileErrors = {}
    if (!nextNickname || [...nextNickname].length > nicknameLimit) {
      nextErrors.nickname = `ニックネームは1〜${nicknameLimit}文字で入力してください。`
    }
    if ([...nextBio].length > bioLimit) nextErrors.bio = `自己紹介文は${bioLimit}文字以内で入力してください。`
    setErrors(nextErrors)
    if (nextErrors.nickname || nextErrors.bio) return

    const changes: ProfileChanges = {}
    if (nextNickname !== currentNickname) changes.nickname = nextNickname
    if (nextBio !== currentBio) changes.bio = nextBio || null
    if (Object.keys(changes).length === 0) {
      setDraft({})
      return
    }

    try {
      await saveProfile(changes)
      setDraft({})
      setStatus('プロフィールを保存しました。')
    } catch (cause) {
      if (cause instanceof ProfileUpdateError) {
        setErrors(cause.fields)
        setError(cause.message)
      } else {
        setError('プロフィールを保存できませんでした。もう一度お試しください。')
      }
    }
  }

  return (
    <form className="mypage-panel mypage-form" aria-labelledby="profile-form-heading" onSubmit={submit} noValidate>
      <header className="mypage-form-header">
        <span className="mypage-form-icon"><Icon name="user" /></span>
        <div>
          <h2 id="profile-form-heading">プロフィール</h2>
          <p className="mypage-hint">ニックネームと自己紹介文は、出品者ページで公開されます。</p>
        </div>
      </header>
      <fieldset disabled={savingProfile}>
        <div className="mypage-field">
          <label htmlFor="profile-nickname">ニックネーム</label>
          <input id="profile-nickname" name="nickname" autoComplete="nickname" required value={nickname}
            aria-invalid={Boolean(errors.nickname)} aria-describedby={errors.nickname ? 'nickname-error' : 'nickname-hint'}
            onChange={(event) => edit('nickname', event.currentTarget.value)} />
          {errors.nickname
            ? <p role="alert" id="nickname-error">{errors.nickname}</p>
            : <p className="mypage-hint" id="nickname-hint">1〜{nicknameLimit}文字</p>}
        </div>
        <div className="mypage-field">
          <label htmlFor="profile-bio">自己紹介文</label>
          <textarea id="profile-bio" name="bio" rows={5} value={bio}
            aria-invalid={Boolean(errors.bio)} aria-describedby={errors.bio ? 'bio-error' : 'bio-hint'}
            onChange={(event) => edit('bio', event.currentTarget.value)} />
          {errors.bio
            ? <p role="alert" id="bio-error">{errors.bio}</p>
            : <p className="mypage-hint" id="bio-hint">任意・{bioLimit}文字まで</p>}
        </div>
      </fieldset>
      <div className="mypage-form-actions">
        <div className="mypage-form-feedback">
          {error && <p role="alert">{error}</p>}
          <p role="status">{status}</p>
        </div>
        <button className="store-button store-button--accent" type="submit" disabled={savingProfile || !changed}>
          <Icon name="check" />
          {savingProfile ? '保存中…' : '変更を保存'}
        </button>
      </div>
    </form>
  )
}

export function AccountSettings() {
  const { state } = useAuth()
  if (state.status !== 'ready') return null

  return (
    <main className="store-shell mypage">
      <BackLink className="store-button" to={paths.myPage}>マイページに戻る</BackLink>
      <h1>アカウント設定</h1>
      <ProfileForm key={state.user.id} user={state.user} />
    </main>
  )
}
