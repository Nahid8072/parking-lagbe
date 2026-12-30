// Everything that needs the code of Google Maps, as one file to load. With an `import()` of its own
// for each map, the bundler would put the shared library into the first load of every page.
export { default as GarageMap } from './GarageMap';
export { default as PickerMap } from './PickerMap';
