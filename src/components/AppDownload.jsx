import { motion, useReducedMotion } from 'framer-motion'
import { useTranslation } from '../i18n'
import logo from '../assets/logo.jpeg'
import './AppDownload.css'

export default function AppDownload() {
  const { t } = useTranslation()
  const reduceMotion = useReducedMotion()
  const reveal = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 28 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.18 },
        transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
      }

  return (
    <section className="app-download" id="download-app" aria-labelledby="app-download-title">
      <div className="app-download-inner">
        <motion.header className="app-download-header" {...reveal}>
          <p className="app-download-eyebrow">
            <span className="material-icons" aria-hidden="true">phone_android</span>
            {t('appDownload.eyebrow', 'J&J STUDENT APP')}
          </p>
          <h2 id="app-download-title">
            {t('appDownload.title', 'Your student portal, ready when you are.')}
          </h2>
          <p className="app-download-intro">
            {t(
              'appDownload.description',
              'Keep your driving lessons close. Check schedules, follow your progress, and get lesson reminders from your phone.',
            )}
          </p>
        </motion.header>

        <div className="app-download-grid">
          <motion.article
            className="app-download-card app-download-card--android"
            {...reveal}
            whileHover={reduceMotion ? undefined : { y: -7, scale: 1.01 }}
          >
            <div className="app-download-card-top">
              <div className="app-download-brand">
                <img src={logo} alt="" />
                <span>{t('appDownload.brand', 'J&J Student Portal')}</span>
              </div>
              <span className="app-download-status app-download-status--available">
                <span aria-hidden="true" />
                {t('appDownload.available', 'Available now')}
              </span>
            </div>

            <div className="app-download-platform">
              <span className="app-download-platform-icon material-icons" aria-hidden="true">android</span>
              <div>
                <h3>{t('appDownload.androidTitle', 'Android app')}</h3>
                <p>
                  {t(
                    'appDownload.androidDescription',
                    'A simple way to stay on top of your training, wherever the road takes you.',
                  )}
                </p>
              </div>
            </div>

            <ul className="app-download-features">
              <li><span className="material-icons" aria-hidden="true">event_available</span>{t('appDownload.featureSchedules', 'View your lesson schedule')}</li>
              <li><span className="material-icons" aria-hidden="true">notifications_active</span>{t('appDownload.featureReminders', 'Get lesson reminders')}</li>
              <li><span className="material-icons" aria-hidden="true">trending_up</span>{t('appDownload.featureProgress', 'Track your course progress')}</li>
            </ul>

            <a
              className="app-download-button"
              href="/downloads/jandj-student-portal.apk"
              download="jandj-student-portal.apk"
            >
              <span className="material-icons" aria-hidden="true">download</span>
              {t('appDownload.downloadAndroid', 'Download Android APK')}
              <span className="material-icons app-download-arrow" aria-hidden="true">arrow_forward</span>
            </a>
            <p className="app-download-meta">
              {t('appDownload.androidMeta', 'Android 7.0 or later · Version 1.0.0 · About 52 MB')}
            </p>
          </motion.article>

          <motion.article
            className="app-download-card app-download-card--ios"
            {...reveal}
            transition={reduceMotion ? undefined : { ...reveal.transition, delay: 0.12 }}
          >
            <div className="app-download-card-top">
              <div className="app-download-brand">
                <img src={logo} alt="" />
                <span>{t('appDownload.brand', 'J&J Student Portal')}</span>
              </div>
              <span className="app-download-status app-download-status--soon">
                {t('appDownload.comingSoon', 'Coming soon')}
              </span>
            </div>

            <div className="app-download-platform">
              <span className="app-download-platform-icon app-download-platform-icon--ios material-icons" aria-hidden="true">phone_iphone</span>
              <div>
                <h3>{t('appDownload.iosTitle', 'iPhone app')}</h3>
                <p>
                  {t(
                    'appDownload.iosDescription',
                    'We are preparing the iOS app. For now, you can access the student portal from your browser.',
                  )}
                </p>
              </div>
            </div>

            <div className="app-download-ios-note">
              <span className="material-icons" aria-hidden="true">open_in_browser</span>
              <span>{t('appDownload.iosNote', 'Use the web portal while we get the iOS app ready.')}</span>
            </div>

            <a className="app-download-button app-download-button--ios" href="/studentportal">
              <span className="material-icons" aria-hidden="true">login</span>
              {t('appDownload.openPortal', 'Open student portal')}
              <span className="material-icons app-download-arrow" aria-hidden="true">arrow_forward</span>
            </a>
            <p className="app-download-meta">
              {t('appDownload.iosMeta', 'iOS app release will be announced here.')}
            </p>
          </motion.article>
        </div>
      </div>
    </section>
  )
}
