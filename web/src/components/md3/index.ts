/**
 * Component primitives, restyled in place in the ARC design language
 * (web/DESIGN.md 8); file, export and prop names keep their MD3 origins.
 *
 * Usage:
 *   import { Button, Card, Chip, TextField, Icon } from "@/components/md3";
 *   import { mdSearch } from "@/components/md3/icons";
 *
 * Icons are imported separately so the icon generator can discover them.
 */
export { cn, withOverrides } from "./cn";
export { Icon } from "./Icon";
export type { IconProps } from "./Icon";
export { Button, IconButton, Fab, buttonClassName } from "./Button";
export type { ButtonProps, ButtonVariant, ButtonSize, ButtonShape, ButtonColor, IconButtonProps, IconButtonVariant, FabProps } from "./Button";
export { Card, Surface, cardClassName } from "./Card";
export type { CardProps, CardVariant, SurfaceProps, SurfaceTone } from "./Card";
export { Chip, chipClassName } from "./Chip";
export type { ChipProps, ChipVariant, ChipRarity } from "./Chip";
export { TextField } from "./TextField";
export type { TextFieldProps, TextFieldVariant } from "./TextField";
export { Select } from "./Select";
export type { SelectProps, SelectOption } from "./Select";
export { Switch, Checkbox, Radio, Slider, RangeSlider } from "./Selection";
export type { SwitchProps, CheckboxProps, RadioProps, SliderProps, RangeSliderProps } from "./Selection";
export { OptionRow, OptionGroupHeader } from "./OptionRow";
export type { OptionRowProps, OptionRowValue, OptionRowCycleProps, OptionRowSwitchProps, OptionRowControlProps, OptionRowControlIds } from "./OptionRow";
export { ButtonGroup } from "./ButtonGroup";
export type { ButtonGroupProps } from "./ButtonGroup";
export { SegmentedButton, ConnectedButtonGroup, Tabs } from "./Segmented";
export type { SegmentOption, SegmentedButtonProps, TabItem, TabsProps } from "./Segmented";
export { Dialog } from "./Dialog";
export type { DialogProps, DialogSize, DialogTone, DialogRole, DialogInitialFocus } from "./Dialog";
export { ConfirmDialog } from "./ConfirmDialog";
export type { ConfirmDialogProps, ConfirmDialogTone } from "./ConfirmDialog";
export { TitleBar } from "./TitleBar";
export type { TitleBarProps } from "./TitleBar";
export { BottomSheet, SideSheet } from "./Sheet";
export type { SideSheetProps } from "./Sheet";
export { LinearProgress, CircularProgress, LoadingIndicator, useDelayedFlag, LOADING_DELAY_MS } from "./Progress";
export { Menu } from "./Menu";
export type { MenuItemDef, MenuProps } from "./Menu";
export { List, ListItem, Divider, Badge, NewMarker, Tooltip, useTooltip, Snackbar, SnackbarCard } from "./Misc";
export type { ListItemProps, SnackbarProps, SnackbarCardProps, SnackbarTone, TooltipSide, UseTooltipOptions } from "./Misc";
export { KeyHint, Callout } from "./KeyHint";
export type { KeyHintProps, KeyHintTone, KeyHintWhen, CalloutProps } from "./KeyHint";
export { HoldButton, useHoldToConfirm } from "./HoldButton";
export type { HoldButtonProps, HoldFallback, HoldPhase, UseHoldToConfirmOptions } from "./HoldButton";
export { useSnackbar } from "@/contexts/SnackbarContext";
export type { SnackbarApi, SnackbarOptions, SnackbarAction } from "@/contexts/SnackbarContext";
export { NavigationDrawerItem, NavigationRailItem, NavigationBar, NavigationBarItem, TopAppBar } from "./Navigation";
export type { TopAppBarProps, TopAppBarVariant } from "./Navigation";
export { useOverlay } from "./useOverlay";
export { PageHeader, SectionCard, Banner, ErrorState, EmptyState, LoadingState, LoadMore, PageContainer, arEnter } from "./Patterns";
