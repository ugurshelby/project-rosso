(function () {
  try {
    var p = localStorage.getItem('rosso-palette')
    var valid = [
      'palette-v1',
      'palette-v2',
      'palette-alternative',
      'palette-clay',
      'palette-latin',
    ]
    var active = 'palette-v2'
    if (p && valid.indexOf(p) !== -1) {
      active = p === 'palette-latin' ? 'palette-clay' : p
    }
    document.documentElement.classList.add(active)
  } catch (e) {
    document.documentElement.classList.add('palette-v2')
  }
})()
