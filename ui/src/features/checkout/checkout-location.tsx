import { LoadStatus, useResource } from '@/components/forms/remote'
import type { DeliveryArea } from '@/lib/api/contracts'
import type { CheckoutLocation } from './checkout.store'

type LocationField = keyof CheckoutLocation

function CityThanas({ city }: { city: DeliveryArea }) {
  const query = new URLSearchParams({ parentId: String(city.id), perPage: '100' })
  const resource = useResource('get_delivery_areas', undefined, query.toString())
  return (
    <optgroup label={city.name}>
      {resource.data?.data
        .filter((area) => area.kind === 'area')
        .map((area) => (
          <option key={area.id} value={area.id}>
            {area.name}
          </option>
        ))}
    </optgroup>
  )
}

function LocationLevel({
  field,
  kind,
  label,
  parent,
  value,
  onChange,
}: {
  field: LocationField
  kind: DeliveryArea['kind']
  label: string
  parent?: string
  value: string
  onChange: (field: LocationField, value: string) => void
}) {
  const query = new URLSearchParams({ perPage: '100' })
  if (parent) query.set('parentId', parent)
  const resource = useResource('get_delivery_areas', undefined, query.toString())
  const areas = resource.data?.data.filter((area) => area.kind === kind) ?? []
  const cities = areas.filter((area) => area.code.startsWith('BD-CITY-'))
  return (
    <div className="form-stack">
      <label className="field">
        {label}
        <select
          required
          name={field}
          value={value}
          disabled={!resource.data}
          onChange={(event) => onChange(field, event.target.value)}
        >
          <option value="">Choose {label.toLowerCase()}</option>
          {areas.map((area) => (
            <option key={area.id} value={area.id}>
              {area.name}
            </option>
          ))}
          {cities.map((city) => (
            <CityThanas city={city} key={city.id} />
          ))}
        </select>
      </label>
      <LoadStatus {...resource} />
      {resource.data && areas.length === 0 && <p>No options are available for this location.</p>}
    </div>
  )
}

export function CheckoutLocationFields({
  location,
  onChange,
}: {
  location: CheckoutLocation
  onChange: (field: LocationField, value: string) => void
}) {
  return (
    <>
      <LocationLevel
        field="divisionId"
        kind="division"
        label="Division"
        value={location.divisionId}
        onChange={onChange}
      />
      {location.divisionId ? (
        <LocationLevel
          key={location.divisionId}
          field="districtId"
          kind="district"
          label="District"
          parent={location.divisionId}
          value={location.districtId}
          onChange={onChange}
        />
      ) : (
        <label className="field">
          District
          <select disabled>
            <option>Choose a division first</option>
          </select>
        </label>
      )}
      {location.districtId ? (
        <LocationLevel
          key={location.districtId}
          field="areaId"
          kind="upazila"
          label="Thana / Upazila"
          parent={location.districtId}
          value={location.areaId}
          onChange={onChange}
        />
      ) : (
        <label className="field">
          Thana / Upazila
          <select disabled>
            <option>Choose a district first</option>
          </select>
        </label>
      )}
    </>
  )
}
