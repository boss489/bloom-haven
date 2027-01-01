export const btn = (cmd: string, label: string, cl = '', disabled = false, title = '') =>
  `<button data-cmd="${cmd}" class="${cl}" ${disabled ? 'disabled' : ''} ${title ? 'aria-label="' + title + '"' : ''}>${label}</button>`
