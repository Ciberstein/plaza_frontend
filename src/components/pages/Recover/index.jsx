import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Input } from '../../ui'
import { notify } from '../../../utils/notify'
import auth from '../../../services/auth.services'

/**
 * Getting back into an account without the password.
 *
 * Two steps on one page: the address, then the code that was mailed to it
 * together with the new password. The first step answers the same whether or
 * not the address has an account — the server is vague on purpose, and the
 * screen must not undo that by behaving differently.
 */
const Recover = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [email, setEmail] = useState(null)

  const ask = useForm({ defaultValues: { email: '' } })
  const reset = useForm({ defaultValues: { code: '', password: '' } })

  const sendCode = async ({ email: address }) => {
    try {
      await auth.forgot({ email: address.trim() })
      setEmail(address.trim())
      notify(t('Recover.Sent'), 'info')
    } catch {
      // Reported by the interceptor.
    }
  }

  const save = async ({ code, password }) => {
    try {
      await auth.reset({ email, code, password })
      notify(t('Recover.Done'), 'success')
      navigate('/access', { replace: true })
    } catch {
      // Reported by the interceptor.
    }
  }

  return (
    <div className="shell py-8 sm:py-12">
      <div className="mx-auto max-w-md rounded-pz border border-line bg-surface p-7 sm:p-9">
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">{t('Recover.Title')}</h1>

        {email ? (
          <form onSubmit={reset.handleSubmit(save)} className="mt-6 flex flex-col gap-5">
            <p className="text-sm text-muted">{t('Recover.CodeIntro', { email })}</p>

            <Input
              label={t('Account.Code.Label')}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              error={reset.formState.errors.code?.message}
              {...reset.register('code', {
                required: t('Account.Code.Required'),
                pattern: { value: /^\d{6}$/, message: t('Account.Code.Pattern') },
              })}
            />

            <Input
              label={t('Recover.NewPassword')}
              type="password"
              autoComplete="new-password"
              hint={t('Recover.NewHint')}
              error={reset.formState.errors.password?.message}
              {...reset.register('password', {
                required: t('Access.Password.Required'),
                minLength: { value: 10, message: t('Password.New.MinLength') },
              })}
            />

            <Button.Action type="submit" full loading={reset.formState.isSubmitting}>
              {t('Recover.Save')}
            </Button.Action>

            <button
              type="button"
              onClick={() => setEmail(null)}
              className="self-start text-sm text-link hover:underline"
            >
              {t('Recover.Resend')}
            </button>
          </form>
        ) : (
          <form onSubmit={ask.handleSubmit(sendCode)} className="mt-6 flex flex-col gap-5">
            <p className="text-sm text-muted">{t('Recover.Intro')}</p>

            <Input
              label={t('Access.Email.Label')}
              type="email"
              autoComplete="email"
              error={ask.formState.errors.email?.message}
              {...ask.register('email', { required: t('Access.Email.Required') })}
            />

            <Button.Action type="submit" full loading={ask.formState.isSubmitting}>
              {t('Recover.Send')}
            </Button.Action>
          </form>
        )}
      </div>

      <p className="mt-6 text-center text-sm">
        <Link to="/access" className="text-muted transition-colors hover:text-ink">{t('Recover.Back')}</Link>
      </p>
    </div>
  )
}

export default Recover
