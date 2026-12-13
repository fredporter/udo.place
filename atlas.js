const coarse = matchMedia("(pointer: coarse)").matches
const map = L.map("atlas", {minZoom: 0, maxZoom: 6, scrollWheelZoom: false,
  // Keep one-finger page scrolling over the map. Zoom buttons remain available.
  dragging: !coarse,
  touchZoom: !coarse})
const bounds = [[-58, -180], [80, 180]]
map.fitBounds(bounds)
if (coarse) {
  const overview = map.getZoom()
  map.setMinZoom(overview)
  map.on("zoomend", () => {
    const zoomed = map.getZoom() > overview
    map.getContainer().classList.toggle("zoomed", zoomed)
    if (zoomed) map.dragging.enable()
    else map.dragging.disable()
  })
}
fetch("/countries-110m.json").then(response => response.json()).then(data => {
  const countries = topojson.feature(data, data.objects.countries)
  const color = getComputedStyle(document.documentElement).getPropertyValue("--usx-color-primary").trim()
  L.geoJSON(countries, {
    style: {weight: 1, color, fillOpacity: 0.24},
    onEachFeature(feature, layer) {
      layer.bindPopup(feature.properties.name)
    }
  }).addTo(map)
  map.attributionControl.addAttribution("Natural Earth · Flâneur")
}).catch(() => {
  map.remove()
  document.querySelector("#atlas").textContent = "Map unavailable. Browse the guides below."
})
