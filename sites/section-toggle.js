(() => {
  function init(redraw) {
    const checkbox = document.getElementById('showSlice');
    const defaultOn = checkbox.defaultChecked;
    const url = new URL(location.href);
    const param = url.searchParams.get('sec');
    const fromScene = param !== null && history.state?.atlasSectionAuto === param;
    let preference = !fromScene && (param === '1' || param === '0') ? param === '1' : undefined;
    let autoInUrl = fromScene;

    function writeUrl(value, automatic = false) {
      const current = new URL(location.href);
      if (value === null) current.searchParams.delete('sec');
      else current.searchParams.set('sec', value);
      history.replaceState({ ...history.state, atlasSectionAuto: automatic ? value : null }, '', current);
    }

    function set(checked, available = true) {
      checkbox.checked = checked;
      checkbox.disabled = !available;
      for (const status of document.querySelectorAll('[data-section-status]')) {
        status.hidden = checked && available;
      }
    }

    set(preference ?? defaultOn);

    checkbox.addEventListener('change', () => {
      preference = checkbox.checked;
      autoInUrl = false;
      writeUrl(preference ? '1' : '0');
      set(preference);
      redraw();
    });

    return {
      enter(showByDefault = defaultOn, available = true) {
        set(preference ?? showByDefault, available);
        if (preference !== undefined) return;
        if (showByDefault !== defaultOn && available) {
          writeUrl(showByDefault ? '1' : '0', true);
          autoInUrl = true;
        } else if (autoInUrl) {
          writeUrl(null);
          autoInUrl = false;
        }
      },
      get visible() {
        return checkbox.checked && !checkbox.disabled;
      }
    };
  }

  window.AtlasSection = { init };
})();
