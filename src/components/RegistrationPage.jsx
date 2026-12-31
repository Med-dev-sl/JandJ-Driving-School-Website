import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useTranslation } from '../i18n'
import useReveal from '../hooks/useReveal'
import './Registration.css'

const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

const FALLBACK_COUNTRIES = [
  { name: 'Sierra Leone', iso2: 'SL', flag: '🇸🇱', calling_code: '+232', national_digits: 8 },
  { name: 'United Kingdom', iso2: 'GB', flag: '🇬🇧', calling_code: '+44', national_digits: 10 },
  { name: 'United States', iso2: 'US', flag: '🇺🇸', calling_code: '+1', national_digits: 10 },
  { name: 'Guinea', iso2: 'GN', flag: '🇬🇳', calling_code: '+224', national_digits: 8 },
  { name: 'Liberia', iso2: 'LR', flag: '🇱🇷', calling_code: '+231', national_digits: 8 },
  { name: 'Ghana', iso2: 'GH', flag: '🇬🇭', calling_code: '+233', national_digits: 9 },
  { name: 'Nigeria', iso2: 'NG', flag: '🇳🇬', calling_code: '+234', national_digits: 10 },
  { name: 'Gambia', iso2: 'GM', flag: '🇬🇲', calling_code: '+220', national_digits: 7 },
  { name: 'Senegal', iso2: 'SN', flag: '🇸🇳', calling_code: '+221', national_digits: 9 },
  { name: 'Ivory Coast', iso2: 'CI', flag: '🇨🇮', calling_code: '+225', national_digits: 8 },
]

const FALLBACK_COURSES = [
  { title: 'Beginner Driver Course', duration: '6 lessons', price: '999.00', tag: 'beginner' },
  { title: 'Refresher Course', duration: '3 lessons', price: '500.00', tag: 'refresher' },
  { title: 'Comprehensive Program', duration: '10 lessons', price: '1500.00', tag: 'popular' },
  { title: 'Intensive Crash Course', duration: '2 weeks', price: '3000.00', tag: 'intensive' },
]

export default function RegistrationPage() {
  const { t } = useTranslation()
  const location = useLocation()

  // State
  const [countries, setCountries] = useState([])
  const [courses, setCourses] = useState([])
  const [regionsData, setRegionsData] = useState([])
  const [citiesData, setCitiesData] = useState([])
  const [currentStep, setCurrentStep] = useState(1)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [successData, setSuccessData] = useState(null)
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)

  useReveal([loading, success, currentStep])

  // Form data
  const [formData, setFormData] = useState({
    surname: '', other_names: '', gender: '', date_of_birth: '',
    nationality: '', birth_region: '', birth_city: '',
    marital_status: '', address: '', phone_numbers: '', occupation: '',
    eye_problem: false, mental_illness: false, severe_illness: false,
    temperament: '', health_explanation: '',
    invited_to_police: false, arrested_by_police: false, detained: false,
    charged_with_offence: false, jailed: false,
    driven_before: false, vehicle_class: '', ready_to_start: false,
    accepts_other_class: false,
    training_type: '', training_duration: '', cost: '', applicant_choice: '',
    passport_photo: null,
  })

  const [errors, setErrors] = useState({})

  // Load reference data
  useEffect(() => {
    const loadAll = async () => {
      try {
        const [countriesRes, coursesRes, regionsRes, citiesRes] = await Promise.all([
          fetch(`${API_BASE}/api/cms/countries/`),
          fetch(`${API_BASE}/api/cms/programs/`),
          fetch(`${API_BASE}/api/cms/regions/`),
          fetch(`${API_BASE}/api/cms/cities/`),
        ])
        const [countriesData, coursesData, regionsData, citiesData] = await Promise.all([
          countriesRes.json(),
          coursesRes.json(),
          regionsRes.json(),
          citiesRes.json(),
        ])
        setCountries(countriesData.countries || FALLBACK_COUNTRIES)
        setCourses(coursesData.programs || FALLBACK_COURSES)
        setRegionsData(regionsData.regions || [])
        setCitiesData(citiesData.cities || [])
      } catch {
        setCountries(FALLBACK_COUNTRIES)
        setCourses(FALLBACK_COURSES)
        setRegionsData([])
        setCitiesData([])
      } finally {
        setLoading(false)
      }
    }
    loadAll()
  }, [])

  // Pre-select program from query param
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const programTitle = params.get('program')
    if (programTitle && courses.length) {
      const match = courses.find(c => c.title === programTitle)
      if (match) {
        setFormData(prev => ({ ...prev, training_type: match.title, training_duration: match.duration, cost: match.price }))
      }
    }
  }, [courses, location.search])

  // Nationality change → filter regions/cities
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    setFormData(prev => ({ ...prev, birth_region: '', birth_city: '' }))
  }, [formData.nationality])

  // Region change → filter cities
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    setFormData(prev => ({ ...prev, birth_city: '' }))
  }, [formData.birth_region])

  // Helpers
  const filteredRegions = regionsData.filter(r => r.country === formData.nationality)
  const filteredCities = citiesData.filter(c =>
    c.country === formData.nationality && (formData.birth_region ? c.region === formData.birth_region : true)
  )

  const country = countries.find(c => c.name === formData.nationality)

  // Phone hint
  const phoneHint = country
    ? `${country.flag} ${country.calling_code} — enter ${country.national_digits} local digits (${(country.calling_code || '').replace(/\D/g, '').length + (country.national_digits || 0)} digits incl. country code)`
    : t('common.selectLanguage', 'Select nationality to load calling code and expected digits')

  // Validation per step
  const validateStep = (step) => {
    const requiredByStep = {
      1: ['surname', 'other_names', 'gender', 'date_of_birth', 'nationality', 'marital_status', 'address', 'phone_numbers', 'occupation'],
      2: ['temperament'],
      3: ['driven_before'],
      4: ['training_type', 'training_duration', 'cost'],
    }
    const fields = requiredByStep[step] || []
    let valid = true
    const newErrors = {}
    fields.forEach(name => {
      const value = formData[name]
      if (name === 'phone_numbers' && formData.phone_numbers) {
        if (country) {
          const digits = formData.phone_numbers.replace(/\D/g, '')
          const cc = (country.calling_code || '').replace(/\D/g, '')
          const local = cc && digits.startsWith(cc) ? digits.slice(cc.length) : digits
          const ok = local.length === (country.national_digits || 0) || digits.length === (cc.length + (country.national_digits || 0))
          if (!ok) {
            newErrors.phone_numbers = t('validation.phoneDigits', `Phone must have ${country.national_digits} local digits (${country.calling_code} + ${country.national_digits} digits)`)
            valid = false
          }
        }
      } else if (!formData[name] || (typeof formData[name] === 'boolean' && !formData[name])) {
        if (!['eye_problem', 'mental_illness', 'severe_illness', 'invited_to_police', 'arrested_by_police', 'detained', 'charged_with_offence', 'jailed', 'driven_before', 'vehicle_class', 'ready_to_start', 'accepts_other_class'].includes(name)) {
          newErrors[name] = t('validation.required', 'This field is required')
          valid = false
        }
      }
    })
    setErrors(newErrors)
    return valid
  }

  // Handle input change
  const handleChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors(prev => { const next = { ...prev }; delete next[name]; return next })
  }

  const handleCheckboxChange = (name) => {
    setFormData(prev => ({ ...prev, [name]: !prev[name] }))
    if (errors[name]) setErrors(prev => { const next = { ...prev }; delete next[name]; return next })
  }

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const okType = /image\/(jpeg|png|webp|gif)/.test(file.type)
    const okSize = file.size <= 5 * 1024 * 1024
    if (!okType || !okSize) {
      setErrors(prev => ({ ...prev, passport_photo: okType ? t('validation.photoSize', 'Photo too large. Maximum 5 MB.') : t('validation.photoType', 'Invalid photo type. Use JPG, PNG or WEBP.') }))
      return
    }
    setPhotoFile(file)
    const url = URL.createObjectURL(file)
    setPhotoPreview(url)
    setFormData(prev => ({ ...prev, passport_photo: file }))
    if (errors.passport_photo) setErrors(prev => { const next = { ...prev }; delete next.passport_photo; return next })
  }

  const removePhoto = () => {
    setPhotoFile(null)
    setPhotoPreview(null)
    setFormData(prev => ({ ...prev, passport_photo: null }))
  }

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, 4))
    }
  }

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1))
  }

  const submitForm = async (e) => {
    e.preventDefault()
    if (!validateStep(currentStep)) return
    if (!photoFile) {
      setErrors(prev => ({ ...prev, passport_photo: t('validation.photoRequired', 'A passport photo is required.') }))
      return
    }

    setSubmitting(true)
    setError('')

    const formDataToSend = new FormData()
    Object.entries(formData).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') {
        if (typeof value === 'boolean') {
          formDataToSend.append(key, value ? 'on' : '')
        } else if (key !== 'passport_photo') {
          formDataToSend.append(key, value)
        }
      }
    })
    if (photoFile) formDataToSend.append('passport_photo', photoFile)

    try {
      const res = await fetch(`${API_BASE}/api/cms/register/`, {
        method: 'POST',
        body: formDataToSend,
      })
      const data = await res.json()
      if (!res.ok || !data.ok) {
        if (data.errors) {
          setErrors(data.errors)
        }
        setError(data.error || data.non_field?.[0] || t('validation.submitError', 'There was a problem submitting your application.'))
        const firstErrorKey = Object.keys(data.errors || {})[0]
        if (firstErrorKey) {
          const step = getStepForField(firstErrorKey)
          if (step !== currentStep) setCurrentStep(step)
        }
        return
      }
      setSuccessData(data)
      setSuccess(true)
    } catch {
      setError(t('validation.networkError', 'Network error. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  const getStepForField = (name) => {
    if (['surname', 'other_names', 'gender', 'date_of_birth', 'nationality', 'birth_region', 'birth_city', 'marital_status', 'address', 'phone_numbers', 'occupation'].includes(name)) return 1
    if (['eye_problem', 'mental_illness', 'severe_illness', 'temperament', 'health_explanation', 'invited_to_police', 'arrested_by_police', 'detained', 'charged_with_offence', 'jailed'].includes(name)) return 2
    if (['driven_before', 'vehicle_class', 'ready_to_start', 'accepts_other_class'].includes(name)) return 3
    if (['training_type', 'training_duration', 'cost', 'applicant_choice'].includes(name)) return 4
    return 1
  }

  const steps = [
    { num: 1, label: t('steps.personal', 'Personal'), short: t('steps.personalShort', 'Identity & Contact') },
    { num: 2, label: t('steps.health', 'Health'), short: t('steps.healthShort', 'Declarations') },
    { num: 3, label: t('steps.experience', 'Experience'), short: t('steps.experienceShort', 'Driving History') },
    { num: 4, label: t('steps.review', 'Review'), short: t('steps.reviewShort', 'Confirm & Submit') },
  ]

  if (loading) {
    return (
      <div className="registration-page" aria-busy="true" aria-label={t('common.loading', 'Loading')}>
        <aside className="sidebar">
          <div className="step-indicator">
            {steps.map((step) => (
              <div key={step.num} className={`step-indicator__step ${step.num === 1 ? 'active' : ''}`}>
                <div className="step-num">{step.num}</div>
                <div className="step-label">
                  <b>{step.label}</b>
                  <small>{step.short}</small>
                </div>
              </div>
            ))}
          </div>
        </aside>
        <div className="registration-inner">
          <div className="reg-card loading">
            <div className="skeleton-loader" aria-label={t('common.loading', 'Loading')} />
          </div>
        </div>
      </div>
    )
  }

  if (success) {
    return (
      <div className="registration-page success">
        <aside className="sidebar">
          <div className="step-indicator">
            {steps.map((step) => (
              <div key={step.num} className="step-indicator__step completed">
                <div className="step-num">{step.num}</div>
                <div className="step-label">
                  <b>{step.label}</b>
                  <small>{step.short}</small>
                </div>
              </div>
            ))}
          </div>
        </aside>
        <div className="registration-inner">
          <div className="success-card" data-reveal="zoom">
            <div className="success-icon" aria-hidden="true"><span className="material-icons">check_circle</span></div>
            <h2>{t('validation.success', 'Application Submitted!')}</h2>
            <p className="success-ref">{t('validation.refPrefix', 'Reference:')}{' '}{successData?.application_number}</p>
            <p>{t('validation.successDetail', 'Your application has been received and is being processed. You will receive a confirmation shortly.')}</p>
            <div className="success-actions">
              <button className="btn btn-primary" onClick={() => { setSuccess(false); setFormData(initialFormData); setCurrentStep(1); setPhotoFile(null); setPhotoPreview(null); setErrors({}); }}>{t('common.registerAnother', 'Register Another')}</button>
              <a href="/" className="btn btn-secondary">{t('common.goHome', 'Go to Homepage')}</a>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="registration-page">
      <aside className="sidebar">
        <div className="step-indicator">
          {steps.map((step) => {
            const isActive = currentStep >= step.num
            const isCompleted = currentStep > step.num
            return (
              <div
                key={step.num}
                className={`step-indicator__step ${isActive ? 'active' : ''}${isCompleted ? ' completed' : ''}`}
                onClick={() => setCurrentStep(step.num)}
                role="button"
                tabIndex={isActive ? 0 : -1}
                aria-disabled={!isActive}
              >
                <div className="step-num">{step.num}</div>
                <div className="step-label">
                  <b>{step.label}</b>
                  <small>{step.short}</small>
                </div>
              </div>
            )
          })}
        </div>
      </aside>

      <div className="registration-inner">
        <header className="reg-header" data-reveal="down">
          <p className="reg-eyebrow">{t('steps.eyebrow', 'Admissions Desk')}</p>
          <h1 id="reg-title">{t('steps.title', 'Start Your Application')}</h1>
          <p>{t('steps.subtitle', 'Complete the four steps below to submit your application.')}</p>
        </header>

        {error && <div className="reg-alert" role="alert">{error}</div>}
        {Object.keys(errors).length > 0 && (
          <div className="reg-alert" role="alert">
            {t('validation.formErrors', 'Please fix the errors below.')}
          </div>
        )}

        <form onSubmit={submitForm} noValidate>
              <input type="hidden" name="passport_photo" value="" />

              {/* Step 1: Personal */}
              <section className={`form-panel${currentStep === 1 ? ' active' : ''}`} data-panel="1" role="tabpanel" aria-labelledby="step1-title" hidden={currentStep !== 1}>
                <div className="panel-heading">
                  <h2 id="step1-title" className="panel-title">
                    <span className="step-num-badge">01</span>
                    {t('steps.personal', 'Personal Details')}
                  </h2>
                  <p className="panel-desc">{t('steps.personalDesc', 'Your official identification and contact details.')}</p>
                </div>

                <div className="photo-hero">
                  <div className="photo-frame" id="photo-frame">
                    {photoPreview ? (
                      <img id="passport-preview" src={photoPreview} alt={t('validation.photoAlt', 'Passport preview')} />
                    ) : (
                      <div className="photo-placeholder" id="photo-placeholder">
                        <span className="material-icons">add_a_photo</span>
                        <b>{t('validation.uploadPhoto', 'Upload passport photo')}</b>
                        <small>JPG, PNG, WEBP · max 5 MB</small>
                      </div>
                    )}
                  </div>
                  <div className="photo-hero-info">
                    <p className="eyebrow">{t('validation.photoRequired', 'Required — first step')}</p>
                    <h4>{t('validation.photoLabel', "Applicant's passport photograph")}</h4>
                    <p>{t('validation.photoDesc', 'The photo must be clear and passport-size, showing the applicant\'s full face. The application cannot continue until it has been uploaded.')}</p>
                    <div className="photo-hero-actions">
                      <label className="btn btn-primary" htmlFor="passport-photo-input">
                        <span className="material-icons">upload</span> {t('validation.choosePhoto', 'Choose photo')}
                      </label>
                      {photoPreview && (
                        <button type="button" className="btn btn-ghost" onClick={removePhoto} aria-label={t('validation.removePhoto', 'Remove photo')}>
                          {t('validation.removePhoto', 'Remove photo')}
                        </button>
                      )}
                    </div>
                    <div className="photo-file-name" id="photo-file-name" hidden={!photoFile}>Selected: {photoFile?.name}</div>
                    {errors.passport_photo && <p className="photo-error" role="alert">{errors.passport_photo}</p>}
                    <input
                      id="passport-photo-input"
                      type="file"
                      name="passport_photo"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileChange}
                      className="visually-hidden"
                    />
                  </div>
                </div>

                <div className="form-section">
                  <div className="section-heading">
                    <span className="section-number">02</span>
                    <div>
                      <h3>{t('steps.personalData', "Applicant's Personal Data")}</h3>
                      <p>{t('steps.personalDataDesc', 'Use the applicant\'s official identification details.')}</p>
                    </div>
                  </div>

                  <div className="form-grid">
                    <Field name="surname" label={t('fields.surname', 'Surname')} value={formData.surname} onChange={handleChange} error={errors.surname} required />
                    <Field name="other_names" label={t('fields.otherNames', 'Other names')} value={formData.other_names} onChange={handleChange} error={errors.other_names} required />
                  </div>

                  <div className="form-grid">
                    <Field name="gender" label={t('fields.gender', 'Gender')} type="select" value={formData.gender} onChange={handleChange} error={errors.gender} required options={[
                      { value: '', label: t('common.select', 'Select') },
                      { value: 'male', label: t('fields.gender.male', 'Male') },
                      { value: 'female', label: t('fields.gender.female', 'Female') },
                      { value: 'other', label: t('fields.gender.other', 'Other') },
                    ]} required />
                    <Field name="date_of_birth" label={t('fields.dob', 'Date of birth')} type="date" value={formData.date_of_birth} onChange={handleChange} error={errors.date_of_birth} required />
                  </div>

                  <div className="form-grid">
                    <Field name="nationality" label={t('fields.nationality', 'Nationality')} type="select" value={formData.nationality} onChange={handleChange} error={errors.nationality} required options={[
                      { value: '', label: t('common.select', 'Select') },
                      ...countries.map(c => ({ value: c.name, label: `${c.flag} ${c.name}` })),
                    ]} required />
                    <Field name="marital_status" label={t('fields.maritalStatus', 'Marital status')} type="select" value={formData.marital_status} onChange={handleChange} error={errors.marital_status} options={[
                      { value: '', label: t('common.select', 'Select') },
                      { value: 'Single', label: t('fields.marital.single', 'Single') },
                      { value: 'Married', label: t('fields.marital.married', 'Married') },
                      { value: 'Separated', label: t('fields.marital.separated', 'Separated') },
                      { value: 'Divorced', label: t('fields.marital.divorced', 'Divorced') },
                      { value: 'Widowed', label: t('fields.marital.widowed', 'Widowed') },
                    ]} required />
                  </div>

                  <div className="section-heading sub-heading">
                    <span className="section-number">03</span>
                    <div>
                      <h3>{t('steps.birthPlace', 'Place of Birth')}</h3>
                      <p>{t('steps.birthPlaceDesc', 'Region and city where the applicant was born.')}</p>
                    </div>
                  </div>

                  <div className="form-grid">
                    <Field name="birth_region" label={t('fields.birthRegion', 'Region')} type="select" value={formData.birth_region} onChange={handleChange} error={errors.birth_region} options={[
                      { value: '', label: t('common.select', 'Select') },
                      ...filteredRegions.map(r => ({ value: r.name, label: r.name })),
                    ]} />
                    <Field name="birth_city" label={t('fields.birthCity', 'City')} type="select" value={formData.birth_city} onChange={handleChange} error={errors.birth_city} options={[
                      { value: '', label: t('common.select', 'Select') },
                      ...filteredCities.map(c => ({ value: c.name, label: c.name })),
                    ]} />
                  </div>

                  <div className="section-heading sub-heading">
                    <span className="section-number">04</span>
                    <div>
                      <h3>{t('steps.contact', 'Contact Information')}</h3>
                      <p>{t('steps.contactDesc', 'Current residential address and phone number.')}</p>
                    </div>
                  </div>

                  <div className="form-grid">
                    <Field name="address" label={t('fields.address', 'Residential address')} type="textarea" value={formData.address} onChange={handleChange} error={errors.address} required rows={2} span2 />
                  </div>

                  <div className="form-grid">
                    <Field name="phone_numbers" label={t('fields.phone', 'Phone number')} value={formData.phone_numbers} onChange={handleChange} error={errors.phone_numbers} required placeholder={`e.g. ${country?.calling_code?.replace('+', '') || ''} 00 000 000`} inputMode="tel" autoComplete="tel">
                      {country && (
                        <div className="phone-pick">
                          <span className="phone-prefix" aria-hidden="true">{country.calling_code}</span>
                          <small className="phone-hint">{phoneHint}</small>
                        </div>
                      )}
                    </Field>
                    <Field name="occupation" label={t('fields.occupation', 'Occupation')} value={formData.occupation} onChange={handleChange} error={errors.occupation} required />
                  </div>
                </div>
              </section>

              {/* Step 2: Health */}
              <section className={`form-panel${currentStep === 2 ? ' active' : ''}`} data-panel="2" role="tabpanel" aria-labelledby="step2-title" hidden={currentStep !== 2}>
                <div className="panel-heading">
                  <h2 id="step2-title" className="panel-title">
                    <span className="step-num-badge">02</span>
                    {t('steps.health', 'Health & Character')}
                  </h2>
                  <p className="panel-desc">{t('steps.healthDesc', 'Health and character declarations.')}</p>
                </div>

                <div className="form-section">
                  <div className="section-heading">
                    <span className="section-number">01</span>
                    <div>
                      <h3>{t('steps.healthDeclarations', 'Health Declarations')}</h3>
                      <p>{t('steps.healthDeclarationsDesc', 'Please declare any health conditions.')}</p>
                    </div>
                  </div>

                  <div className="question-list">
                    {[
                      { name: 'eye_problem', label: t('fields.eyeProblem', 'Problems with eyesight') },
                      { name: 'mental_illness', label: t('fields.mentalIllness', 'Mental illness') },
                      { name: 'severe_illness', label: t('fields.severeIllness', 'Severe physical illness') },
                    ].map(q => (
                      <label key={q.name} className="check-row">
                        <input
                          type="checkbox"
                          name={q.name}
                          checked={formData[q.name]}
                          onChange={() => handleCheckboxChange(q.name)}
                          aria-describedby={`${q.name}-hint`}
                        />
                        <span>{q.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="form-section">
                  <div className="section-heading">
                    <span className="section-number">02</span>
                    <div>
                      <h3>{t('steps.characterDeclarations', 'Character Declarations')}</h3>
                      <p>{t('steps.characterDeclarationsDesc', 'Please declare any police or legal involvement.')}</p>
                    </div>
                  </div>

                  <div className="question-list">
                    {[
                      { name: 'invited_to_police', label: t('fields.invitedPolice', 'Ever invited to a police station') },
                      { name: 'arrested_by_police', label: t('fields.arrestedPolice', 'Ever arrested by the police') },
                      { name: 'detained', label: t('fields.detained', 'Ever detained') },
                      { name: 'charged_with_offence', label: t('fields.chargedOffence', 'Ever charged with an offence') },
                      { name: 'jailed', label: t('fields.jailed', 'Ever imprisoned') },
                    ].map(q => (
                      <label key={q.name} className="check-row">
                        <input
                          type="checkbox"
                          name={q.name}
                          checked={formData[q.name]}
                          onChange={() => handleCheckboxChange(q.name)}
                          aria-describedby={`${q.name}-hint`}
                        />
                        <span>{q.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="form-section">
                  <div className="section-heading">
                    <span className="section-number">03</span>
                    <div>
                      <h3>{t('steps.additionalInfo', 'Additional Information')}</h3>
                      <p>{t('steps.additionalInfoDesc', 'If you answered yes to any declaration, please explain.')}</p>
                    </div>
                  </div>

                  <div className="form-grid">
                    <Field name="temperament" label={t('fields.temperament', 'Temperament')} value={formData.temperament} onChange={handleChange} error={errors.temperament} required />
                    <Field name="health_explanation" label={t('fields.healthExplanation', 'Explanation')} type="textarea" value={formData.health_explanation} onChange={handleChange} error={errors.health_explanation} rows={3} span2 />
                  </div>
                </div>
              </section>

              {/* Step 3: Experience */}
              <section className={`form-panel${currentStep === 3 ? ' active' : ''}`} data-panel="3" role="tabpanel" aria-labelledby="step3-title" hidden={currentStep !== 3}>
                <div className="panel-heading">
                  <h2 id="step3-title" className="panel-title">
                    <span className="step-num-badge">03</span>
                    {t('steps.experience', 'Driving Experience')}
                  </h2>
                  <p className="panel-desc">{t('steps.experienceDesc', 'Tell us where the applicant is starting from.')}</p>
                </div>

                <div className="form-section">
                  <div className="section-heading">
                    <span className="section-number">01</span>
                    <div>
                      <h3>{t('steps.drivingHistory', 'Driving History')}</h3>
                      <p>{t('steps.drivingHistoryDesc', 'Has the applicant driven before?')}</p>
                    </div>
                  </div>

                  <div className="question-list">
                    {[
                      { name: 'driven_before', label: t('fields.drivenBefore', 'Has driven a vehicle before') },
                    ].map(q => (
                      <label key={q.name} className="check-row">
                        <input
                          type="checkbox"
                          name={q.name}
                          checked={formData[q.name]}
                          onChange={() => handleCheckboxChange(q.name)}
                        />
                        <span>{q.label}</span>
                      </label>
                    ))}
                  </div>

                  <div className="form-grid">
                    <Field name="vehicle_class" label={t('fields.vehicleClass', 'Vehicle class')} type="select" value={formData.vehicle_class} onChange={handleChange} error={errors.vehicle_class} options={[
                      { value: '', label: t('common.select', 'Select') },
                      { value: 'A', label: t('fields.vehicleClass.A', 'A — Motorcycle') },
                      { value: 'B', label: t('fields.vehicleClass.B', 'B — Car/Light Van') },
                      { value: 'C', label: t('fields.vehicleClass.C', 'C — Medium Goods') },
                      { value: 'D', label: t('fields.vehicleClass.D', 'D — Bus') },
                      { value: 'E', label: t('fields.vehicleClass.E', 'E — Articulated') },
                      { value: 'F', label: t('fields.vehicleClass.F', 'F — Tractor') },
                    ]} />
                  </div>
                </div>

                <div className="form-section">
                  <div className="section-heading">
                    <span className="section-number">02</span>
                    <div>
                      <h3>{t('steps.readiness', 'Readiness & Preferences')}</h3>
                      <p>{t('steps.readinessDesc', 'When can the applicant start?')}</p>
                    </div>
                  </div>

                  <div className="question-list">
                    {[
                      { name: 'ready_to_start', label: t('fields.readyToStart', 'Ready to start classes now') },
                      { name: 'accepts_other_class', label: t('fields.acceptsOtherClass', 'Accepts other vehicle classes') },
                    ].map(q => (
                      <label key={q.name} className="check-row">
                        <input
                          type="checkbox"
                          name={q.name}
                          checked={formData[q.name]}
                          onChange={() => handleCheckboxChange(q.name)}
                        />
                        <span>{q.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </section>

              {/* Step 4: Training */}
              <section className={`form-panel${currentStep === 4 ? ' active' : ''}`} data-panel="4" role="tabpanel" aria-labelledby="step4-title" hidden={currentStep !== 4}>
                <div className="panel-heading">
                  <h2 id="step4-title" className="panel-title">
                    <span className="step-num-badge">04</span>
                    {t('steps.training', 'Training Details')}
                  </h2>
                  <p className="panel-desc">{t('steps.trainingDesc', 'Select the planned training package.')}</p>
                </div>

                <div className="form-section">
                  <div className="section-heading">
                    <span className="section-number">01</span>
                    <div>
                      <h3>{t('steps.trainingSelection', 'Training Selection')}</h3>
                      <p>{t('steps.trainingSelectionDesc', 'Choose your training package. Duration and cost will auto-fill.')}</p>
                    </div>
                  </div>

                  <div className="form-grid">
                    <Field name="training_type" label={t('fields.trainingType', 'Training type')} type="select" value={formData.training_type} onChange={handleChange} error={errors.training_type} required options={[
                      { value: '', label: t('common.select', 'Select') },
                      ...courses.map(c => ({ value: c.title, label: `${c.flag || ''} ${c.title}` })),
                    ]} />
                    <Field name="training_duration" label={t('fields.duration', 'Duration')} type="select" value={formData.training_duration} onChange={handleChange} error={errors.training_duration} required options={[
                      { value: '', label: t('common.select', 'Select') },
                      ...(formData.training_type ? (courses.find(c => c.title === formData.training_type)?.duration ? [courses.find(c => c.title === formData.training_type).duration] : []) : []),
                      ...Array.from(new Set(courses.map(c => c.duration).filter(Boolean))).map(d => ({ value: d, label: d })),
                    ]} />
                  </div>

                  <div className="form-grid">
                    <Field name="cost" label={t('fields.cost', 'Cost (SLe)')} type="select" value={formData.cost} onChange={handleChange} error={errors.cost} required options={[
                      { value: '', label: t('common.select', 'Select') },
                      ...(formData.training_type ? (courses.find(c => c.title === formData.training_type)?.price ? [courses.find(c => c.title === formData.training_type).price] : []) : []),
                      ...Array.from(new Set(courses.map(c => c.price).filter(Boolean))).map(p => ({ value: p, label: `SLe ${p}` })),
                    ]} />
                    <Field name="applicant_choice" label={t('fields.applicantChoice', "Applicant's choice")} value={formData.applicant_choice} onChange={handleChange} error={errors.applicant_choice} />
                  </div>
                </div>

                <div className="form-section">
                  <div className="section-heading">
                    <span className="section-number">02</span>
                    <div>
                      <h3>{t('steps.review', 'Review & Submit')}</h3>
                      <p>{t('steps.reviewDesc', 'Please review your information before submitting.')}</p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Footer actions */}
              <footer className="reg-footer">
                <button type="button" className="btn btn-secondary" onClick={prevStep} disabled={currentStep === 1} hidden={currentStep === 1}>
                  <span className="material-icons">arrow_back</span> {t('common.back', 'Back')}
                </button>
                <span className="step-status">{t('steps.status', 'Step')} {currentStep} {t('steps.of', 'of')} 4</span>
                <button type="button" className="btn btn-secondary" onClick={nextStep} disabled={currentStep === 4} hidden={currentStep === 4}>
                  {t('common.next', 'Continue')} <span className="material-icons">arrow_forward</span>
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting} hidden={currentStep !== 4}>
                  {submitting ? t('common.submitting', 'Submitting…') : t('common.submit', 'Submit Application')} <span className="material-icons">check_circle</span>
                </button>
              </footer>
</form>
        </div>
      </div>
    )
  }

function Field({ name, label, type = 'text', value, onChange, error, required, options, rows, span2, inputMode, autoComplete, placeholder, children }) {
  return (
    <div className={`field${span2 ? ' span-2' : ''}`}>
      <label htmlFor={name}>{label}{required && <em>*</em>}</label>
      {type === 'select' ? (
        <select
          id={name}
          name={name}
          value={value}
          onChange={e => onChange(name, e.target.value)}
          required={required}
          aria-invalid={!!error}
          aria-describedby={error ? `${name}-error` : undefined}
        >
          {options.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      ) : type === 'textarea' ? (
        <textarea
          id={name}
          name={name}
          value={value}
          onChange={e => onChange(name, e.target.value)}
          required={required}
          aria-invalid={!!error}
          aria-describedby={error ? `${name}-error` : undefined}
          rows={rows || 3}
        />
      ) : (
        <input
          id={name}
          name={name}
          type={type}
          value={value}
          onChange={e => onChange(name, e.type === 'checkbox' ? e.target.checked : e.target.value)}
          required={required}
          aria-invalid={!!error}
          aria-describedby={error ? `${name}-error` : undefined}
          inputMode={inputMode}
          autoComplete={autoComplete}
          placeholder={placeholder}
        />
      )}
      {children}
      {error && <small id={`${name}-error`} className="field-error" role="alert">{error}</small>}
    </div>
  )
}

const initialFormData = {
  surname: '', other_names: '', gender: '', date_of_birth: '', nationality: '', birth_region: '', birth_city: '',
  marital_status: '', address: '', phone_numbers: '', occupation: '',
  eye_problem: false, mental_illness: false, severe_illness: false, temperament: '', health_explanation: '',
  invited_to_police: false, arrested_by_police: false, detained: false, charged_with_offence: false, jailed: false,
  driven_before: false, vehicle_class: '', ready_to_start: false, accepts_other_class: false,
  training_type: '', training_duration: '', cost: '', applicant_choice: '',
  passport_photo: null,
}
