const searchField = { clearable: true, hideDetails: 'auto' } as const;
export const searchDefaults = {
  VTextField: searchField,
  VSelect: searchField,
  VAutocomplete: searchField
};

const editField = { hideDetails: 'auto' } as const;
export const editDefaults = {
  VRow: { density: 'comfortable' },
  VFileInput: editField,
  VInput: editField,
  VTextField: editField,
  VPasswordInput: editField,
  VTextarea: editField,
  VSelect: editField,
  VAutocomplete: editField,
  VCombobox: editField,
  VNumberInput: editField,
  VCheckbox: editField,
  VRadioGroup: editField,
  VSwitch: editField
} as const;
