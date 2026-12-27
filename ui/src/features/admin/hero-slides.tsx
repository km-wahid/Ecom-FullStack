import { ActionStatus, Field, LoadStatus, useAction, useResource } from '@/components/forms/remote'
import { api } from '@/lib/api/client'
import type { Responses } from '@/lib/api/contracts'
import { AdminAccess } from './session'

type Slide = Responses['get_homepage_hero']['data']['slides'][number]

function SlideEditor({ slide, reload }: { slide: Slide; reload: () => Promise<void> }) {
  const action = useAction()
  return (
    <form
      className="panel form-stack"
      onSubmit={(event) => {
        event.preventDefault()
        const element = event.currentTarget
        const form = new FormData(element)
        const image = form.get('image')
        if (image instanceof File && !image.size) form.delete('image')
        void action.run(async () => {
          await api('put_admin_homepage_hero_slot', { params: { slot: slide.slot }, form })
          const picker = element.querySelector<HTMLInputElement>('input[type="file"]')
          if (picker) picker.value = ''
          await reload()
          action.setMessage('Slide saved.')
        })
      }}
    >
      <h2>Slide {slide.slot}</h2>
      <img src={slide.imageUrl} alt={slide.title} width={240} loading="lazy" />
      <Field
        name="title"
        label="Title"
        defaultValue={slide.title}
        required
        maxLength={180}
        error={action.fields.title}
      />
      <Field
        name="linkUrl"
        label="Storefront link"
        defaultValue={slide.linkUrl}
        required
        maxLength={2048}
        error={action.fields.linkUrl}
      />
      <Field
        name="image"
        label="Replacement photo (optional)"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        error={action.fields.image}
      />
      <button className="button" type="submit" disabled={action.busy}>
        Save slide
      </button>
      <ActionStatus action={action} pendingLabel="Saving slide…" />
    </form>
  )
}

function Editors() {
  const resource = useResource('get_homepage_hero')
  return (
    <>
      <LoadStatus {...resource} />
      {resource.data?.data.slides.map((slide) => (
        <SlideEditor key={slide.slot} slide={slide} reload={resource.reload} />
      ))}
    </>
  )
}

export default function HeroSlidesAdmin() {
  return (
    <section className="container section form-stack">
      <h1>Homepage slides</h1>
      <AdminAccess operation="put_admin_homepage_hero_slot">
        <Editors />
      </AdminAccess>
    </section>
  )
}
