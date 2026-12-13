const coarse = matchMedia("(pointer: coarse)").matches
const atlas = document.querySelector("#atlas")
const map = L.map(atlas, {
  crs: L.CRS.EPSG4326, zoomSnap: 0, maxZoom: 6,
  maxBounds: [[-90,-180],[90,180]], maxBoundsViscosity: 1,
  scrollWheelZoom: false, dragging: !coarse, touchZoom: !coarse
})
function overview() {
  map.invalidateSize()
  const zoom = Math.log2(map.getSize().x / 512)
  map.setMinZoom(zoom)
  map.setView([0,0], zoom, {animate:false})
}
overview()
map.on("zoomend", () => {
  const zoomed = map.getZoom() > map.getMinZoom()
  atlas.classList.toggle("zoomed", zoomed)
  if (coarse) {
    if (zoomed) map.dragging.enable()
    else map.dragging.disable()
  }
})
map.on("resize", overview)

const lines = []
for (let x = -165; x <= 165; x += 15) lines.push([[-90,x],[90,x]])
for (let y = -75; y <= 75; y += 15) lines.push([[y,-180],[y,180]])
L.polyline(lines, {className:"meridian", interactive:false, weight:.6}).addTo(map)

const points = Array.from({length:8}, (_,i) =>
  '<g transform="rotate(' + i*45 + ') scale(' + (i%2 ? .65 : 1) + ')"><path d="M0 -44L-7 0H0Z" fill="currentColor"/><path d="M0 -44L7 0H0Z" fill="var(--paper)"/></g>'
).join("")
atlas.insertAdjacentHTML("beforeend", '<svg class="rose" aria-hidden="true" viewBox="-50 -61 100 111"><text y="-47" text-anchor="middle" font-family="serif" fill="currentColor">N</text><g stroke="currentColor" fill="none"><circle r="32"/><circle r="28" stroke-dasharray="1 2"/>'+points+'</g></svg>')

// Leaflet draws straight lines across longitude jumps. Unwrap each island,
// then repeat only the polygons that extend past the edge of the plate.
function splitSeam(geometry) {
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates
  const result = []
  for (const polygon of polygons) {
    const ring = polygon[0]
    for (let i = 1; i < ring.length; i++) {
      const delta = ring[i][0] - ring[i-1][0]
      ring[i][0] -= 360 * Math.round(delta / 360)
    }
    if (Math.abs(ring[0][0] - ring.at(-1)[0]) > 180) {
      // The Antarctic coastline closes through the South Pole.
      ring.push([ring.at(-1)[0], -90], [ring[0][0], -90], ring[0])
    }
    result.push(polygon)
    const offset = ring.some(([x]) => x > 180) ? -360 : ring.some(([x]) => x < -180) ? 360 : 0
    if (offset) result.push(polygon.map(r => r.map(([x,y]) => [x+offset,y])))
  }
  return {type:"MultiPolygon", coordinates:result}
}

const tints = ["green-800","red-700","yellow-700","cyan-800","red-400","green-600"]
fetch("/countries-110m.json").then(response => response.json()).then(data => {
  const countries = topojson.feature(data, data.objects.countries)
  for (const feature of countries.features) feature.geometry = splitSeam(feature.geometry)
  let index = 0
  L.geoJSON(countries, {
    style: {weight:.65, className:"country"},
    onEachFeature(feature, layer) {
      const tint = tints[index++ % tints.length]
      layer.on("add", () => layer.getElement().style.setProperty("--tint",
        "color-mix(in srgb,var(--usx-color-" + tint + ") 40%,var(--paper))"))
      layer.bindPopup(feature.properties.name)
    }
  }).addTo(map)
  for (const [lat,lng,name] of [[-19,-131,"Pacifique"],[9,-35,"Atlantique"],[-25,81,"Indien"]]) {
    const icon = L.divIcon({className:"ocean", iconSize:[72,28],
      html:'<span lang="fr">Océan<br>'+name+'</span>'})
    L.marker([lat,lng], {icon, interactive:false, keyboard:false}).addTo(map)
  }
  map.attributionControl.addAttribution("Natural Earth · Flâneur")
}).catch(() => {
  map.remove()
  atlas.textContent = "Map unavailable. Browse the guides below."
})
