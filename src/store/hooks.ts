import { useDispatch, useSelector } from 'react-redux';
import type { RootState, AppDispatch } from './store';

// Plain react-redux's useSelector/useDispatch don't know the shape of
// YOUR store — they're generic. These two wrappers bake in your
// RootState and AppDispatch types once, here, so every component
// that imports these (instead of the originals) gets full
// autocomplete and type-checking for free, with no repeated typing.
export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
