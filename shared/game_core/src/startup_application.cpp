#include <caocao/startup_application.hpp>

#include <algorithm>
#include <cstdio>
#include <iterator>

namespace caocao::game {
namespace {

constexpr Rect kApplicationMenuWindow{215, 134, 209, 172};
constexpr Rect kApplicationMenuButtons[] = {
    {230, 171, 176, 30},
    {230, 201, 176, 30},
    {230, 231, 176, 30},
    {230, 261, 176, 30},
};
constexpr std::int32_t kApplicationMenuCommands[] = {1027, 1028, 1058, 1059};
constexpr std::int32_t kVersionInfoDialog = 348;
constexpr std::int32_t kEnvironmentDialog = 107;
constexpr std::int32_t kSmallMapCommand = 108;
constexpr std::int32_t kLoadDialog = 337;
constexpr std::int32_t kSaveDialog = 338;
constexpr std::int32_t kSaveNoticeDialog = 339;
constexpr std::int32_t kSaveConfirmDialog = 340;
constexpr std::int32_t kItemOverviewDialog = 325;
constexpr std::int32_t kTerrainOverviewDialog = 335;
constexpr std::int32_t kTreasureCatalogDialog = 333;
constexpr std::int32_t kRosterOverviewDialog = 186;
constexpr std::int32_t kUnitInfoDialog = 166;
constexpr std::int32_t kEditorDialog = 40152;
// 0x44A971 creates the SmallMap popup with WS_POPUP|WS_CAPTION|WS_SYSMENU.
// The captured Win32 geometry is client+6 by client+29, with a 3-pixel left
// border and a 25-pixel caption/top border. Its client image is exactly six
// pixels per battlefield cell; 0x461157 converts those pixels back to the
// 48-pixel battle camera coordinate system by an 8:1 ratio.
constexpr std::int32_t kSmallMapClientX = 3;
constexpr std::int32_t kSmallMapClientY = 25;
constexpr std::int32_t kSmallMapOuterExtraWidth = 6;
constexpr std::int32_t kSmallMapOuterExtraHeight = 29;
constexpr std::int32_t kSmallMapPixelsPerCell = 6;
constexpr std::int32_t kSmallMapCameraScale = 8;
constexpr std::int32_t kVersionInfoWindowWidth = 315;
constexpr std::int32_t kVersionInfoWindowHeight = 146;
constexpr Rect kVersionInfoClientRect{8, 31, 299, 107};
constexpr Rect kVersionInfoConfirmRect{108, 75, 65, 21};
constexpr std::int32_t kEnvironmentWindowWidth = 261;
constexpr std::int32_t kEnvironmentWindowHeight = 368;
constexpr Rect kEnvironmentClientRect{8, 31, 245, 329};
constexpr Rect kEnvironmentConfirmRect{33, 294, 75, 21};
constexpr Rect kEnvironmentCancelRect{137, 294, 75, 21};
constexpr Rect kEnvironmentComboRect{92, 261, 92, 20};
// The engine resource still carries the hidden 372x248 template, but the live
// save window is created at 362x229 with a 356x200 client. These values match
// the reverse-engineered Win32 runtime and keep Web hit testing on the same
// geometry as the desktop host.
constexpr std::int32_t kSaveWindowWidth = 362;
constexpr std::int32_t kSaveWindowHeight = 229;
constexpr Rect kSaveClientRect{3, 29, 356, 200};
constexpr Rect kSaveListRect{6, 23, 344, 153};
constexpr Rect kSaveCancelRect{275, 173, 75, 21};
constexpr std::int32_t kSaveConfirmWindowWidth = 198;
constexpr std::int32_t kSaveConfirmWindowHeight = 125;
constexpr Rect kSaveConfirmClientRect{8, 31, 182, 86};
constexpr Rect kSaveConfirmYesRect{10, 54, 75, 21};
constexpr Rect kSaveConfirmNoRect{96, 54, 75, 21};
// 0x46F335 grows resource 340 from its 182-pixel message control geometry.
// The save-complete notice is the 0x153 live client measured at 119x86; the
// hidden 111-pixel template is not the runtime window.
constexpr std::int32_t kSaveNoticeWindowWidth = 135;
constexpr std::int32_t kSaveNoticeWindowHeight = 125;
constexpr Rect kSaveNoticeClientRect{8, 31, 119, 86};
constexpr Rect kSaveNoticeOkRect{22, 54, 75, 21};
constexpr std::int32_t kItemOverviewWindowWidth = 493;
constexpr std::int32_t kItemOverviewWindowHeight = 353;
constexpr Rect kItemOverviewClientRect{8, 31, 477, 314};
constexpr Rect kItemOverviewTabRect{2, 2, 474, 285};
constexpr Rect kItemOverviewWeaponListRect{3, 23, 461, 260};
constexpr Rect kItemOverviewItemListRect{3, 23, 380, 260};
constexpr Rect kItemOverviewConfirmRect{401, 290, 75, 21};
constexpr std::int32_t kItemOverviewWeaponListControl = 1457;
constexpr std::int32_t kItemOverviewItemListControl = 1003;
constexpr std::int32_t kItemOverviewTabControl = 1029;
constexpr std::int32_t kItemOverviewHeaderHeight = 16;
constexpr std::int32_t kItemOverviewRowHeight = 16;
constexpr std::int32_t kItemOverviewVisibleRows = 15;
constexpr std::int32_t kItemOverviewTabWidth = 60;
constexpr std::int32_t kItemOverviewTabHeight = 18;
constexpr std::int32_t kItemOverviewConsumableCount = 17;
constexpr std::int32_t kItemOverviewConsumableFirstItem = 87;

constexpr Rect item_overview_list_rect(std::int32_t tab) noexcept {
  return tab == 1 ? kItemOverviewItemListRect : kItemOverviewWeaponListRect;
}

constexpr std::int32_t item_overview_list_control(
    std::int32_t tab) noexcept {
  return tab == 1 ? kItemOverviewItemListControl
                  : kItemOverviewWeaponListControl;
}

constexpr bool is_item_overview_list_control(
    std::int32_t control_id) noexcept {
  return control_id == kItemOverviewWeaponListControl ||
         control_id == kItemOverviewItemListControl;
}
constexpr std::int32_t kTerrainOverviewWindowWidth = 606;
constexpr std::int32_t kTerrainOverviewWindowHeight = 419;
constexpr Rect kTerrainOverviewClientRect{8, 31, 590, 380};
constexpr Rect kTerrainOverviewListRect{12, 26, 570, 324};
constexpr Rect kTerrainOverviewConfirmRect{518, 356, 66, 21};
constexpr std::int32_t kTerrainOverviewListControl = 1026;
constexpr std::int32_t kTerrainOverviewHeaderHeight = 16;
constexpr std::int32_t kTerrainOverviewRowHeight = 49;
constexpr std::int32_t kTerrainOverviewVisibleRows = 6;
constexpr std::int32_t kTerrainOverviewRows = 28;
constexpr std::int32_t kTreasureCatalogWindowWidth = 526;
constexpr std::int32_t kTreasureCatalogWindowHeight = 435;
constexpr Rect kTreasureCatalogClientRect{8, 31, 510, 396};
constexpr Rect kTreasureCatalogConfirmRect{202, 137, 75, 21};
constexpr std::int32_t kTreasureCatalogCardControl = 1045;
constexpr std::int32_t kTreasureCatalogColumns = 3;
constexpr std::int32_t kTreasureCatalogVisibleRows = 6;
constexpr std::int32_t kTreasureCatalogCardWidth = 170;
constexpr std::int32_t kTreasureCatalogCardHeight = 66;
constexpr std::int32_t kTreasureCatalogEntryCount = 50;
constexpr std::int32_t kTreasureCatalogMaximumScrollRow =
    (kTreasureCatalogEntryCount - 1) / kTreasureCatalogColumns -
    kTreasureCatalogVisibleRows + 1;
constexpr std::int32_t kTreasureDetailWindowWidth = 308;
constexpr std::int32_t kTreasureDetailWindowHeight = 224;
constexpr Rect kTreasureDetailClientRect{3, 3, 302, 218};
constexpr Rect kTreasureDetailConfirmRect{228, 192, 68, 20};
constexpr std::int32_t kRosterOverviewWindowWidth = 597;
constexpr std::int32_t kRosterOverviewWindowHeight = 305;
constexpr Rect kRosterOverviewClientRect{8, 31, 581, 266};
constexpr Rect kRosterOverviewListRect{6, 3, 569, 230};
constexpr Rect kRosterOverviewFriendlyRect{20, 246, 53, 14};
constexpr Rect kRosterOverviewEnemyRect{80, 246, 45, 14};
constexpr Rect kRosterOverviewConfirmRect{507, 240, 68, 20};
constexpr std::int32_t kRosterOverviewListControl = 1026;
constexpr std::int32_t kRosterOverviewFriendlyControl = 1033;
constexpr std::int32_t kRosterOverviewEnemyControl = 1043;
constexpr std::int32_t kRosterOverviewHeaderHeight = 16;
constexpr std::int32_t kRosterOverviewRowHeight = 14;
constexpr std::int32_t kRosterOverviewVisibleRows = 15;
constexpr std::int32_t kRosterOverviewColumnCount = 11;
constexpr std::array<std::int32_t, kRosterOverviewColumnCount>
    kRosterOverviewRequestedColumnWidths{
        60, 76, 28, 36, 66, 66, 44, 44, 44, 44, 44};
constexpr std::int32_t kUnitInfoWindowWidth = 285;
constexpr std::int32_t kUnitInfoWindowHeight = 340;
constexpr Rect kUnitInfoClientRect{3, 26, 279, 311};
constexpr Rect kUnitInfoPreviousRect{6, 284, 60, 20};
constexpr Rect kUnitInfoNextRect{66, 284, 60, 20};
constexpr Rect kUnitInfoConfirmRect{171, 284, 68, 20};
constexpr Rect kUnitInfoTabRect{125, 5, 150, 273};
constexpr std::int32_t kUnitInfoItemDetailWindowWidth = 308;
constexpr std::int32_t kUnitInfoItemDetailWindowHeight = 224;
constexpr Rect kUnitInfoItemDetailConfirmRect{228, 192, 68, 20};
constexpr std::int32_t kUnitInfoTabControl = 1029;
constexpr std::int32_t kUnitInfoPreviousControl = 1027;
constexpr std::int32_t kUnitInfoNextControl = 1028;
constexpr std::array<Rect, 3> kUnitInfoItemHitRects{{
    {17, 6, 111, 65},
    {17, 81, 111, 66},
    {17, 156, 111, 66},
}};
constexpr std::int32_t kNativeDialogConfirmControl = 2;
constexpr std::int32_t kEnvironmentConfirmControl = 1;
constexpr std::int32_t kEnvironmentCancelControl = 2;
constexpr std::int32_t kEnvironmentComboControl = 1488;
constexpr std::int32_t kSaveListControl = 1487;
constexpr std::int32_t kSaveConfirmYesControl = 6;
constexpr std::int32_t kSaveConfirmNoControl = 7;
constexpr std::int32_t kSaveNoticeOkControl = 6;
constexpr std::int32_t kSaveRowCount = 10;
constexpr std::int32_t kEditorWindowWidth = 486;
constexpr std::int32_t kEditorWindowHeight = 372;
constexpr Rect kEditorClientRect{8, 31, 470, 333};
constexpr Rect kEditorListRect{8, 8, 454, 284};
constexpr Rect kEditorDecreaseRect{8, 303, 58, 21};
constexpr Rect kEditorIncreaseRect{72, 303, 58, 21};
constexpr Rect kEditorResetRect{292, 303, 74, 21};
constexpr Rect kEditorConfirmRect{372, 303, 74, 21};
constexpr std::int32_t kEditorListControl = 4100;
constexpr std::int32_t kEditorDecreaseControl = 4101;
constexpr std::int32_t kEditorIncreaseControl = 4102;
constexpr std::int32_t kEditorResetControl = 4103;
constexpr std::int32_t kEditorHeaderHeight = 20;
constexpr std::int32_t kEditorRowHeight = 24;
constexpr std::int32_t kEditorVisibleRows = 11;
constexpr std::int32_t kEditorCommand = 40152;
constexpr const char* kEnvironmentDialoguePatternLabels[] = {
    "\xBB\xA8\xC9\xAB\xA3\xB1",
    "\xBB\xA8\xC9\xAB\xA3\xB2",
    "\xBB\xA8\xC9\xAB\xA3\xB3",
    "\xBB\xA8\xC9\xAB\xA3\xB4",
    "\xCE\xDE",
};
constexpr const char* kApplicationMenuLabels[] = {
    "\u5f00\u59cb\u65b0\u6e38\u620f",
    "\u8bfb\u53d6\u5b58\u6863\u8fdb\u5ea6",
    "\u73af\u5883\u8bbe\u5b9a",
    "\u7ed3\u675f\u6e38\u620f",
};

// APPMENU labels are native CP936 bytes. The Canvas renderer consumes the same
// captured GDI glyph masks as the story and dialog surfaces.
constexpr const char* kTopMenuLabels[] = {
    "\xCE\xC4\xBC\xFE",
    "\xB9\xA6\xC4\xDC",
    "\xC7\xE9\xB1\xA8",
    "\xB1\xB6\xCB\xD9",
    "\xB1\xE0\xBC\xAD\xC6\xF7",
};
constexpr const std::int32_t kTopMenuLabelSizes[] = {4, 4, 4, 4, 6};
constexpr Rect kTopMenuRootRects[] = {
    {8, -19, 38, 19},
    {46, -19, 38, 19},
    {84, -19, 38, 19},
    {122, -19, 38, 19},
    {160, -19, 58, 19},
};

struct TopMenuItemDefinition {
  std::int32_t command;
  const char* label;
  std::int32_t label_size;
  std::int32_t state;
  std::int32_t height;
};

// Resource APPMENU. State zero is an enabled row, one is a resource-disabled
// row, and three is the native MF_SEPARATOR branch.
constexpr TopMenuItemDefinition kFileMenuItems[] = {
    {102, "\xB6\xC1\xC8\xA1", 4, 0, 22},
    {101, "\xB1\xA3\xB4\xE6", 4, 0, 22},
    {0, "", 0, 3, 9},
    {104, "\xBD\xE1\xCA\xF8\xD3\xCE\xCF\xB7", 8, 0, 22},
};
constexpr TopMenuItemDefinition kFunctionMenuItems[] = {
    {107, "\xBB\xB7\xBE\xB3\xC9\xE8\xB6\xA8", 8, 0, 22},
    {110, "\xBC\xEC\xCB\xF7\xCE\xB4\xD6\xB4\xD0\xD0\xB2\xBF\xB6\xD3", 14, 1, 22},
    {109, "\xBD\xE1\xCA\xF8\xBB\xD8\xBA\xCF", 8, 1, 22},
};
constexpr TopMenuItemDefinition kIntelligenceMenuItems[] = {
    {105, "\xCE\xE4\xBD\xAB\xD2\xBB\xC0\xC0", 8, 0, 22},
    {40147, "\xB3\xD6\xD3\xD0\xB5\xC0\xBE\xDF\xD2\xBB\xC0\xC0", 12, 0, 22},
    {40150, "\xB5\xD8\xD0\xCE\xC7\xE9\xB1\xA8\xD2\xBB\xC0\xC0", 12, 0, 22},
    {40151, "\xB1\xA6\xCE\xEF\xCD\xBC\xBC\xF8", 8, 0, 22},
    {106, "\xCA\xA4\xC0\xFB\xCC\xF5\xBC\xFE", 8, 1, 22},
    {108, "\xD5\xBD\xB3\xA1\xCB\xF5\xD0\xA1\xCD\xBC", 10, 1, 22},
    {0, "", 0, 3, 9},
    {40073, "\xB0\xE6\xB1\xBE\xC7\xE9\xB1\xA8", 8, 0, 22},
};

// The reconstructed desktop target appends this popup through AutoDLL. Keep
// the command ids and labels identical so both hosts dispatch the same rows.
constexpr std::int32_t kSpeedMenuCommand1x = 0x7e80;
constexpr std::int32_t kSpeedMenuCommand2x = 0x7e81;
constexpr std::int32_t kSpeedMenuCommand3x = 0x7e82;
constexpr std::int32_t kSpeedMenuCommand5x = 0x7e83;
constexpr TopMenuItemDefinition kSpeedMenuItems[] = {
    {kSpeedMenuCommand1x, "1x", 2, 0, 22},
    {kSpeedMenuCommand2x, "2x", 2, 0, 22},
    {kSpeedMenuCommand3x, "3x", 2, 0, 22},
    {kSpeedMenuCommand5x, "5x", 2, 0, 22},
};
constexpr TopMenuItemDefinition kEditorMenuItems[] = {
    {kEditorCommand,
     "\xB1\xE0\xBC\xAD\xB1\xF8\xD6\xD6\xB9\xA5\xBB\xF7\xB7\xB6\xCE\xA7",
     14, 0, 22},
};

constexpr const char* kPressVideoAsset = "assets/video/Press.webm";
constexpr const char* kLogoVideoAsset = "assets/video/Logo.webm";
constexpr const char* kOpenVideoAsset = "assets/video/Open.webm";
constexpr const char* kEndVideoAsset = "assets/video/End.webm";
constexpr const char* kThirdWaveAsset = "assets/native/logo12.png";
constexpr const char* kApplicationClientAsset = "assets/native/native-startup-client.png";
constexpr const char* kApplicationMenuActiveAsset = "assets/native/native-main-menu-window.png";
constexpr const char* kApplicationMenuInactiveAsset = "assets/native/native-main-menu-inactive.png";
constexpr const char* kStartupMusicAsset = "assets/audio/bgm/18-AudioTrack 18.mp3";
constexpr const char* kUiSoundZeroAsset = "assets/audio/native/se00.wav";

constexpr std::uint32_t kThirdWaveHoldMs = 3000;

bool contains(const Rect& rect, std::int32_t x, std::int32_t y) noexcept {
  return x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
}

const TopMenuItemDefinition* top_menu_items(std::int32_t root,
                                            std::int32_t* count) noexcept {
  if (count == nullptr) return nullptr;
  switch (root) {
    case 0:
      *count = static_cast<std::int32_t>(std::size(kFileMenuItems));
      return kFileMenuItems;
    case 1:
      *count = static_cast<std::int32_t>(std::size(kFunctionMenuItems));
      return kFunctionMenuItems;
    case 2:
      *count = static_cast<std::int32_t>(std::size(kIntelligenceMenuItems));
      return kIntelligenceMenuItems;
    case 3:
      *count = static_cast<std::int32_t>(std::size(kSpeedMenuItems));
      return kSpeedMenuItems;
    case 4:
      *count = static_cast<std::int32_t>(std::size(kEditorMenuItems));
      return kEditorMenuItems;
    default:
      *count = 0;
      return nullptr;
  }
}

std::int32_t top_menu_popup_width(std::int32_t root) noexcept {
  switch (root) {
    case 0: return 140;
    case 1: return 176;
    case 2: return 164;
    case 3: return 80;
    case 4: return 210;
    default: return 0;
  }
}

std::int32_t speed_menu_rate(std::int32_t command) noexcept {
  switch (command) {
    case kSpeedMenuCommand1x: return 1;
    case kSpeedMenuCommand2x: return 2;
    case kSpeedMenuCommand3x: return 3;
    case kSpeedMenuCommand5x: return 5;
    default: return 0;
  }
}

std::int32_t top_menu_popup_height(std::int32_t root) noexcept {
  std::int32_t count = 0;
  const auto* items = top_menu_items(root, &count);
  std::int32_t height = 0;
  for (std::int32_t index = 0; index < count; ++index) {
    height += items[index].height;
  }
  return height;
}

Rect environment_control_rect(std::int32_t control_id) noexcept {
  switch (control_id) {
    case kEnvironmentConfirmControl: return kEnvironmentConfirmRect;
    case kEnvironmentCancelControl: return kEnvironmentCancelRect;
    case 1036: return {14, 51, 216, 21};
    case 1037: return {14, 74, 216, 21};
    case 1038: return {14, 96, 216, 23};
    case 1005: return {14, 119, 216, 23};
    case 1006: return {14, 141, 216, 23};
    case 1034: return {44, 228, 48, 12};
    case 1044: return {104, 228, 47, 12};
    case 1040: return {164, 228, 48, 12};
    case 1016: return {14, 213, 216, 33};
    case 1033: return {44, 185, 48, 12};
    case 1043: return {104, 185, 47, 12};
    case 1035: return {164, 185, 48, 12};
    case 1487: return {14, 170, 216, 33};
    case kEnvironmentComboControl: return kEnvironmentComboRect;
    default: return {};
  }
}

std::int32_t roster_class_type(std::int32_t class_id) noexcept {
  if (class_id < 0x27) return class_id / 3;
  if (class_id < 0x35) return class_id - 0x1a;
  return 0x1b;
}

std::int32_t roster_class_order(std::int32_t class_id) noexcept {
  constexpr std::array<std::int32_t, 0x1b> kWeaponClassOrder{
      0x19, 0x00, 0x12, 0x0d, 0x03, 0x04, 0x01, 0x02, 0x07,
      0x0f, 0x0e, 0x06, 0x0c, 0x10, 0x11, 0x05, 0x0b, 0x08,
      0x0a, 0x09, 0x13, 0x14, 0x17, 0x18, 0x15, 0x16, 0x1a};
  const auto movement = roster_class_type(class_id & 0xff);
  std::int32_t index = 0;
  while (index < static_cast<std::int32_t>(kWeaponClassOrder.size()) &&
         movement != kWeaponClassOrder[static_cast<std::size_t>(index)]) {
    ++index;
  }
  auto order = (0x1b - index) * 3;
  if (class_id < 0x27) order += class_id % 3;
  return order & 0xff;
}

std::array<std::int32_t, kRosterOverviewColumnCount>
roster_column_widths() noexcept {
  std::array<std::int32_t, kRosterOverviewColumnCount> result{};
  std::int32_t requested_total = 0;
  for (const auto width : kRosterOverviewRequestedColumnWidths) {
    requested_total += width;
  }
  const auto client_width = kRosterOverviewListRect.width - 21;
  std::int32_t available = client_width;
  for (std::int32_t index = kRosterOverviewColumnCount - 1; index >= 0; --index) {
    auto width = static_cast<std::int32_t>(
        (static_cast<std::int64_t>(
             kRosterOverviewRequestedColumnWidths[static_cast<std::size_t>(index)]) *
             client_width +
         requested_total / 2) /
        requested_total);
    available -= width;
    if (index == 0) width += available;
    result[static_cast<std::size_t>(index)] = width;
  }
  return result;
}

}  // namespace

StartupApplication::StartupApplication() noexcept { reset(0); }

void StartupApplication::reset(std::uint32_t now_ms) noexcept {
  stage_ = Stage::press_video;
  third_wave_deadline_ms_ = now_ms;
  focused_ = true;
  menu_visible_ = false;
  hovered_menu_ = -1;
  pressed_menu_ = -1;
  top_menu_open_root_ = -1;
  top_menu_hovered_root_ = -1;
  top_menu_hovered_item_ = -1;
  top_menu_pressed_item_ = -1;
  top_menu_enabled_ = false;
  pointer_x_ = -1;
  pointer_y_ = -1;
  pointer_screen_x_ = -1;
  pointer_screen_y_ = -1;
  screen_width_ = 0;
  screen_height_ = 0;
  screen_window_x_ = 0;
  screen_window_y_ = 0;
  native_dialog_resource_ = 0;
  native_dialog_hovered_control_ = -1;
  native_dialog_pressed_control_ = -1;
  native_dialog_close_hovered_ = false;
  native_dialog_close_pressed_ = false;
  small_map_open_ = false;
  small_map_auto_attempted_ = false;
  small_map_dragging_ = false;
  small_map_close_hovered_ = false;
  small_map_close_pressed_ = false;
  small_map_pointer_active_ = false;
  small_map_pointer_window_x_ = -1;
  small_map_pointer_window_y_ = -1;
  small_map_drag_pointer_x_ = 0;
  small_map_drag_pointer_y_ = 0;
  small_map_drag_viewport_x_ = 0;
  small_map_drag_viewport_y_ = 0;
  save_dialog_selected_row_ = -1;
  save_dialog_hovered_row_ = -1;
  editor_selected_row_ = -1;
  editor_hovered_row_ = -1;
  editor_scroll_row_ = 0;
  item_overview_tab_ = 0;
  item_overview_hovered_tab_ = -1;
  item_overview_selected_rows_[0] = -1;
  item_overview_selected_rows_[1] = -1;
  item_overview_hovered_row_ = -1;
  item_overview_scroll_rows_[0] = 0;
  item_overview_scroll_rows_[1] = 0;
  item_overview_item_detail_open_ = false;
  item_overview_item_detail_item_id_ = -1;
  item_overview_item_detail_level_ = -1;
  item_overview_item_detail_experience_ = -1;
  terrain_overview_selected_row_ = -1;
  terrain_overview_hovered_row_ = -1;
  terrain_overview_scroll_row_ = 0;
  treasure_catalog_hovered_index_ = -1;
  treasure_catalog_scroll_row_ = 0;
  treasure_catalog_detail_index_ = -1;
  native_item_detail_origin_x_ = -1;
  native_item_detail_origin_y_ = -1;
  native_item_detail_dragging_ = false;
  native_item_detail_drag_offset_x_ = 0;
  native_item_detail_drag_offset_y_ = 0;
  roster_overview_friendly_ = true;
  roster_overview_selected_row_ = -1;
  roster_overview_hovered_row_ = -1;
  roster_overview_scroll_row_ = 0;
  roster_overview_sort_column_ = 0;
  roster_overview_slots_.clear();
  unit_info_unit_id_ = -1;
  unit_info_roster_row_ = -1;
  unit_info_page_ = 0;
  unit_info_hovered_tab_ = -1;
  unit_info_pressed_tab_ = -1;
  unit_info_hovered_item_ = -1;
  unit_info_pressed_item_ = -1;
  unit_info_item_detail_open_ = false;
  unit_info_item_detail_item_id_ = -1;
  unit_info_item_detail_level_ = -1;
  unit_info_item_detail_experience_ = -1;
  native_item_detail_origin_x_ = -1;
  native_item_detail_origin_y_ = -1;
  native_item_detail_dragging_ = false;
  native_item_detail_drag_offset_x_ = 0;
  native_item_detail_drag_offset_y_ = 0;
  native_dialog_parent_resource_ = 0;
  pending_save_action_ = 0;
  pending_save_slot_ = -1;
  environment_combo_open_ = false;
  environment_combo_hovered_option_ = -1;
  environment_settings_ = {};
  environment_draft_ = environment_settings_;
  client_width_ = kStartupClientWidth;
  client_height_ = kStartupClientHeight;
  host_viewport_width_ = 0;
  host_viewport_height_ = 0;
  auto_maximized_ = false;
  queued_command_ = 0;
  audio_head_ = 0;
  audio_count_ = 0;
  for (auto& asset : audio_asset_storage_) asset.clear();
  story_.reset();
  story_.set_environment_behavior(environment_settings_.keep_dialogue_open,
                                  environment_settings_.message_speed,
                                  environment_settings_.movement_speed);
  story_.set_client_size(client_width_, client_height_);
  story_selector_ = 0;
  queued_story_selector_ = -1;
  story_completion_handled_ = false;
  direct_scenario_entry_ = false;
  queued_story_asset_.clear();
}

void StartupApplication::update(std::uint32_t now_ms) noexcept {
  now_ms_ = now_ms;
  if (small_map_open_ && story_.scene_mode() != 3) close_small_map();
  if (story_.scene_mode() != 3) {
    small_map_auto_attempted_ = false;
  } else if (!small_map_auto_attempted_ && story_.battle_width() > 0 &&
             story_.battle_height() > 0) {
    // 0x44D092/0x44D427 test DAT_004B0770 bit 0x8000 and show the native
    // SmallMap window after the battle surfaces have been initialized. Keep
    // the one-shot latch so manually closing it does not reopen it every tick.
    small_map_auto_attempted_ = true;
    if (environment_settings_.auto_minimap) {
      small_map_open_ = true;
      small_map_dragging_ = false;
      small_map_pointer_active_ = false;
    }
  }
  // 0x42B95E: PRESS.AVI, LOGO.E5[12], a three-second hold, LOGO.AVI and the
  // application-menu surface. Only the static third-wave frame is timed here;
  // the host reports decoder completion for the two video boundaries.
  if (stage_ == Stage::third_wave_still &&
      static_cast<std::int32_t>(now_ms - third_wave_deadline_ms_) >= 0) {
    stage_ = Stage::logo_video;
  }
  if (stage_ == Stage::opening_scene) {
    story_.update(now_ms);
    StoryAudioEvent story_audio;
    while (story_.take_audio_event(story_audio)) {
      queue_story_audio_event(story_audio);
    }
    // A battlefield EEX block terminator is not the scenario boundary. S_00's
    // opening continues through side passes and returns to player command while
    // scene mode remains 3. The queue advances when either a non-battle program
    // completes, the authored terminator returns through the queue path, or
    // native battle state 3 is consumed by 0x42C223 as result bit 0x20.
    if (!(direct_scenario_entry_ && story_.player_command_ready()) &&
        story_.complete() &&
        (story_.scene_mode() != 3 || story_.script_status() == 7 ||
         story_.battle_outcome_resolved() || story_.battle_state_byte() == 3)) {
      queue_completed_story();
    }
  }
  sync_client_surface();
}

void StartupApplication::media_finished(std::int32_t media, std::uint32_t now_ms) noexcept {
  now_ms_ = now_ms;
  if (media == 0 && stage_ == Stage::press_video) {
    enter_third_wave(now_ms);
  } else if (media == 1 && stage_ == Stage::logo_video) {
    enter_application_menu();
  } else if (story_.ui_media_completion_id() == media) {
    // 0x42F754 maps UI modes 0..3 to LOGO, OPEN, END and PRESS. Media ids
    // 0/1 remain the startup PRESS/LOGO boundaries, so UI modes start at 2.
    story_.update(now_ms);
    story_.finish_ui_media();
  }
}

void StartupApplication::enter_third_wave(std::uint32_t now_ms) noexcept {
  stage_ = Stage::third_wave_still;
  third_wave_deadline_ms_ = now_ms + kThirdWaveHoldMs;
}

void StartupApplication::enter_application_menu() noexcept {
  stage_ = Stage::application_menu;
  menu_visible_ = true;
  hovered_menu_ = -1;
  pressed_menu_ = -1;
  queue_audio({AudioCommand::Type::play_music, kStartupMusicAsset, 18, true});
}

void StartupApplication::queue_completed_story() noexcept {
  if (story_completion_handled_) return;
  story_completion_handled_ = true;
  // 0x418C00 calls 0x418E30 on the common record, which increments byte +7;
  // 0x417ED2 then derives the next R_xx/S_xx filename from that selector.
  if (story_selector_ < 115) {
    ++story_selector_;
    queued_story_selector_ = story_selector_;
    update_queued_story_asset();
  }
}

void StartupApplication::update_queued_story_asset() noexcept {
  if (queued_story_selector_ < 0) {
    queued_story_asset_.clear();
    return;
  }
  const auto prefix = (queued_story_selector_ & 1) != 0 ? 'S' : 'R';
  const auto high = queued_story_selector_ / 20;
  const auto low = (queued_story_selector_ % 20) / 2;
  queued_story_asset_.assign(1, prefix);
  queued_story_asset_.push_back('_');
  queued_story_asset_.push_back(static_cast<char>('0' + high));
  queued_story_asset_.push_back(static_cast<char>('0' + low));
  queued_story_asset_.append(".EEX");
}

bool StartupApplication::load_queued_story(const std::uint8_t* data, std::size_t size,
                                           std::string* error) noexcept {
  if (queued_story_selector_ < 0) {
    if (error != nullptr) *error = "no queued story";
    return false;
  }
  const auto scenario = queued_story_selector_ / 2;
  if (!story_.load_continuation(data, size, error)) return false;
  story_.set_combat_scenario(scenario);
  queued_story_selector_ = -1;
  queued_story_asset_.clear();
  story_completion_handled_ = false;
  direct_scenario_entry_ = false;
  story_.start(now_ms_);
  // StoryRuntime::start performs the native execution-state reset. Reinstall
  // the scenario's map selector after that reset so the web renderer opens the
  // correct battlefield immediately, before the first animation frame.
  story_.set_combat_scenario(scenario);
  if (scenario == 0) story_.begin_scenario_opening();
  top_menu_enabled_ = true;
  return true;
}

bool StartupApplication::prepare_direct_scenario(std::int32_t scenario) noexcept {
  if (scenario < 0 || scenario >= 58) return false;
  // Direct scenario selection is the odd S_xx member of the native 0..115
  // R/S queue. It skips the campaign handoff but still uses the native
  // scenario-indexed combat record, map selectors and default Cao-only party.
  story_selector_ = scenario * 2 + 1;
  queued_story_selector_ = -1;
  queued_story_asset_.clear();
  story_completion_handled_ = false;
  story_.set_combat_scenario(scenario);
  story_.seed_default_direct_scenario_party();
  small_map_auto_attempted_ = false;
  direct_scenario_entry_ = true;
  return true;
}

void StartupApplication::set_focus(bool focused) noexcept {
  focused_ = focused;
  if (!focused_) {
    hovered_menu_ = -1;
    pressed_menu_ = -1;
    native_dialog_close_hovered_ = false;
    native_dialog_close_pressed_ = false;
    close_top_menu();
    top_menu_hovered_root_ = -1;
  }
}

std::int32_t StartupApplication::hit_test_menu(std::int32_t x, std::int32_t y) const noexcept {
  if (!focused_ || !menu_visible_ || !contains(kApplicationMenuWindow, x, y)) {
    return -1;
  }
  for (std::int32_t index = 0; index < kApplicationMenuCount; ++index) {
    if (contains(kApplicationMenuButtons[index], x, y)) {
      return index;
    }
  }
  return -1;
}

std::int32_t StartupApplication::hit_test_top_menu_root(
    std::int32_t x, std::int32_t y) const noexcept {
  if (!focused_) return -1;
  for (std::int32_t index = 0; index < kTopMenuCount; ++index) {
    if (top_menu_root_state(index) != 0) continue;
    if (contains(kTopMenuRootRects[index], x, y)) return index;
  }
  return -1;
}

std::int32_t StartupApplication::hit_test_top_menu_item(
    std::int32_t root, std::int32_t x, std::int32_t y) const noexcept {
  std::int32_t count = 0;
  const auto* items = top_menu_items(root, &count);
  if (items == nullptr || x < kTopMenuRootRects[root].x ||
      x >= kTopMenuRootRects[root].x + top_menu_popup_width(root)) {
    return -1;
  }
  std::int32_t item_y = 0;
  for (std::int32_t index = 0; index < count; ++index) {
    if (y >= item_y && y < item_y + items[index].height) return index;
    item_y += items[index].height;
  }
  return -1;
}

void StartupApplication::close_top_menu() noexcept {
  top_menu_open_root_ = -1;
  top_menu_hovered_item_ = -1;
  top_menu_pressed_item_ = -1;
}

void StartupApplication::open_native_dialog(std::int32_t resource) noexcept {
  // 0x47C0E9 hides the auxiliary SmallMap popup before a native dialog owner
  // is activated. Keep that window ordering in the shared state machine.
  close_small_map();
  native_dialog_resource_ = resource;
  native_dialog_hovered_control_ = -1;
  native_dialog_pressed_control_ = -1;
  native_dialog_close_hovered_ = false;
  native_dialog_close_pressed_ = false;
  environment_combo_open_ = false;
  environment_combo_hovered_option_ = -1;
  save_dialog_hovered_row_ = -1;
  editor_selected_row_ = -1;
  editor_hovered_row_ = -1;
  editor_scroll_row_ = 0;
  item_overview_tab_ = 0;
  item_overview_hovered_tab_ = -1;
  item_overview_selected_rows_[0] = -1;
  item_overview_selected_rows_[1] = -1;
  item_overview_hovered_row_ = -1;
  item_overview_scroll_rows_[0] = 0;
  item_overview_scroll_rows_[1] = 0;
  item_overview_item_detail_open_ = false;
  item_overview_item_detail_item_id_ = -1;
  item_overview_item_detail_level_ = -1;
  item_overview_item_detail_experience_ = -1;
  treasure_catalog_hovered_index_ = -1;
  treasure_catalog_scroll_row_ = 0;
  treasure_catalog_detail_index_ = -1;
  native_item_detail_origin_x_ = -1;
  native_item_detail_origin_y_ = -1;
  native_item_detail_dragging_ = false;
  native_item_detail_drag_offset_x_ = 0;
  native_item_detail_drag_offset_y_ = 0;
  roster_overview_friendly_ = true;
  roster_overview_selected_row_ = -1;
  roster_overview_hovered_row_ = -1;
  roster_overview_scroll_row_ = 0;
  roster_overview_sort_column_ = 0;
  roster_overview_slots_.clear();
  unit_info_unit_id_ = -1;
  unit_info_roster_row_ = -1;
  unit_info_page_ = 0;
  unit_info_hovered_tab_ = -1;
  unit_info_pressed_tab_ = -1;
  unit_info_hovered_item_ = -1;
  unit_info_pressed_item_ = -1;
  unit_info_item_detail_open_ = false;
  unit_info_item_detail_item_id_ = -1;
  unit_info_item_detail_level_ = -1;
  unit_info_item_detail_experience_ = -1;
  native_dialog_parent_resource_ = 0;
  if (resource == kRosterOverviewDialog) rebuild_roster_overview();
  if (resource == kLoadDialog || resource == kSaveDialog) {
    save_dialog_selected_row_ = 0;
    pending_save_action_ = resource == kSaveDialog ? 101 : 102;
    pending_save_slot_ = -1;
  }
  if (resource == kEnvironmentDialog) {
    environment_draft_ = environment_settings_;
  }
  if (resource == kEditorDialog) {
    editor_selected_row_ = 0;
  }
}

void StartupApplication::close_native_dialog() noexcept {
  native_dialog_resource_ = 0;
  native_dialog_hovered_control_ = -1;
  native_dialog_pressed_control_ = -1;
  native_dialog_close_hovered_ = false;
  native_dialog_close_pressed_ = false;
  environment_combo_open_ = false;
  environment_combo_hovered_option_ = -1;
  save_dialog_hovered_row_ = -1;
  editor_hovered_row_ = -1;
  item_overview_hovered_tab_ = -1;
  item_overview_hovered_row_ = -1;
  item_overview_item_detail_open_ = false;
  item_overview_item_detail_item_id_ = -1;
  item_overview_item_detail_level_ = -1;
  item_overview_item_detail_experience_ = -1;
  terrain_overview_hovered_row_ = -1;
  treasure_catalog_hovered_index_ = -1;
  treasure_catalog_detail_index_ = -1;
  native_item_detail_origin_x_ = -1;
  native_item_detail_origin_y_ = -1;
  native_item_detail_dragging_ = false;
  native_item_detail_drag_offset_x_ = 0;
  native_item_detail_drag_offset_y_ = 0;
  roster_overview_hovered_row_ = -1;
  unit_info_unit_id_ = -1;
  unit_info_roster_row_ = -1;
  unit_info_page_ = 0;
  unit_info_hovered_tab_ = -1;
  unit_info_pressed_tab_ = -1;
  unit_info_hovered_item_ = -1;
  unit_info_pressed_item_ = -1;
  unit_info_item_detail_open_ = false;
  unit_info_item_detail_item_id_ = -1;
  unit_info_item_detail_level_ = -1;
  unit_info_item_detail_experience_ = -1;
  native_dialog_parent_resource_ = 0;
}

std::int32_t StartupApplication::roster_overview_row_count() const noexcept {
  return static_cast<std::int32_t>(roster_overview_slots_.size());
}

std::int32_t StartupApplication::roster_overview_row_slot(
    std::int32_t row) const noexcept {
  return row >= 0 &&
                 row < static_cast<std::int32_t>(roster_overview_slots_.size())
             ? roster_overview_slots_[static_cast<std::size_t>(row)]
             : -1;
}

std::int32_t StartupApplication::roster_overview_row_actor_byte(
    std::int32_t row, std::int32_t offset) const noexcept {
  const auto slot = roster_overview_row_slot(row);
  if (slot < 0 || offset < 0 || offset >= 0x24) return -1;
  return story_.battle_actor(slot).bytes[static_cast<std::size_t>(offset)];
}

std::int32_t StartupApplication::unit_info_actor_slot() const noexcept {
  return roster_overview_row_slot(unit_info_roster_row_);
}

bool StartupApplication::unit_info_can_previous() const noexcept {
  return native_dialog_resource_ == kUnitInfoDialog &&
         unit_info_roster_row_ > 0;
}

bool StartupApplication::unit_info_can_next() const noexcept {
  return native_dialog_resource_ == kUnitInfoDialog &&
         unit_info_roster_row_ >= 0 &&
         unit_info_roster_row_ + 1 < roster_overview_row_count();
}

void StartupApplication::open_unit_info_from_roster(
    std::int32_t row) noexcept {
  const auto slot = roster_overview_row_slot(row);
  if (slot < 0) return;
  const auto unit_id = story_.battle_actor(slot).unit_id;
  if (unit_id >= 0x200) return;
  native_dialog_parent_resource_ = native_dialog_resource_;
  native_dialog_resource_ = kUnitInfoDialog;
  native_dialog_hovered_control_ = -1;
  native_dialog_pressed_control_ = -1;
  native_dialog_close_hovered_ = false;
  native_dialog_close_pressed_ = false;
  unit_info_roster_row_ = row;
  unit_info_unit_id_ = unit_id;
  unit_info_page_ = 0;
  unit_info_hovered_tab_ = -1;
  unit_info_pressed_tab_ = -1;
  unit_info_hovered_item_ = -1;
  unit_info_pressed_item_ = -1;
  unit_info_item_detail_open_ = false;
  unit_info_item_detail_item_id_ = -1;
  unit_info_item_detail_level_ = -1;
  unit_info_item_detail_experience_ = -1;
  native_item_detail_origin_x_ = -1;
  native_item_detail_origin_y_ = -1;
  native_item_detail_dragging_ = false;
  native_item_detail_drag_offset_x_ = 0;
  native_item_detail_drag_offset_y_ = 0;
  roster_overview_selected_row_ = row;
  keep_roster_overview_selection_visible();
}

void StartupApplication::select_unit_info_roster_row(
    std::int32_t row) noexcept {
  const auto slot = roster_overview_row_slot(row);
  if (slot < 0) return;
  const auto unit_id = story_.battle_actor(slot).unit_id;
  if (unit_id >= 0x200) return;
  unit_info_roster_row_ = row;
  unit_info_unit_id_ = unit_id;
  roster_overview_selected_row_ = row;
  keep_roster_overview_selection_visible();
}

void StartupApplication::open_unit_info_item_detail(
    std::int32_t item_slot) noexcept {
  if (native_dialog_resource_ != kUnitInfoDialog || unit_info_page_ != 1 ||
      item_slot < 0 || item_slot >= 3 || unit_info_unit_id_ < 0) {
    return;
  }
  const auto item_id = story_.character_byte(
      unit_info_unit_id_, 0x2e + item_slot * 3);
  if (item_id < 0 || item_id >= 0x68) return;
  const auto level = story_.character_byte(
      unit_info_unit_id_, 0x2f + item_slot * 3);
  const auto experience = story_.character_byte(
      unit_info_unit_id_, 0x30 + item_slot * 3);
  unit_info_item_detail_open_ = true;
  unit_info_item_detail_item_id_ = item_id;
  unit_info_item_detail_level_ = level;
  unit_info_item_detail_experience_ = experience;
  place_native_item_detail_at_pointer();
  native_dialog_hovered_control_ = -1;
  native_dialog_pressed_control_ = -1;
}

void StartupApplication::close_unit_info_item_detail() noexcept {
  if (!unit_info_item_detail_open_) return;
  unit_info_item_detail_open_ = false;
  unit_info_item_detail_item_id_ = -1;
  unit_info_item_detail_level_ = -1;
  unit_info_item_detail_experience_ = -1;
  native_item_detail_origin_x_ = -1;
  native_item_detail_origin_y_ = -1;
  native_item_detail_dragging_ = false;
  native_item_detail_drag_offset_x_ = 0;
  native_item_detail_drag_offset_y_ = 0;
  unit_info_pressed_item_ = -1;
  native_dialog_hovered_control_ = -1;
  native_dialog_pressed_control_ = -1;
  set_pointer(pointer_x_, pointer_y_);
}

void StartupApplication::close_native_top_dialog() noexcept {
  if (native_dialog_resource_ == kUnitInfoDialog &&
      native_dialog_parent_resource_ == kRosterOverviewDialog) {
    native_dialog_resource_ = kRosterOverviewDialog;
    native_dialog_parent_resource_ = 0;
    native_dialog_pressed_control_ = -1;
    native_dialog_close_pressed_ = false;
    unit_info_unit_id_ = -1;
    unit_info_page_ = 0;
    unit_info_hovered_tab_ = -1;
    unit_info_pressed_tab_ = -1;
    unit_info_hovered_item_ = -1;
    unit_info_pressed_item_ = -1;
    unit_info_item_detail_open_ = false;
    unit_info_item_detail_item_id_ = -1;
    unit_info_item_detail_level_ = -1;
    unit_info_item_detail_experience_ = -1;
    native_item_detail_origin_x_ = -1;
    native_item_detail_origin_y_ = -1;
    native_item_detail_dragging_ = false;
    native_item_detail_drag_offset_x_ = 0;
    native_item_detail_drag_offset_y_ = 0;
    set_pointer(pointer_x_, pointer_y_);
    return;
  }
  close_native_dialog();
}

void StartupApplication::rebuild_roster_overview() noexcept {
  roster_overview_slots_.clear();
  for (std::int32_t slot = 0; slot < 0x73; ++slot) {
    const auto& actor = story_.battle_actor(slot);
    if (actor.status_class != 2) continue;
    const bool friendly = actor.bytes[4] < 0x23;
    if (friendly != roster_overview_friendly_) continue;
    roster_overview_slots_.push_back(slot);
  }
  sort_roster_overview(roster_overview_sort_column_);
}

void StartupApplication::sort_roster_overview(std::int32_t column) noexcept {
  if (column < 0 || column >= kRosterOverviewColumnCount) return;
  const auto value = [this, column](std::int32_t slot) -> std::int64_t {
    const auto& actor = story_.battle_actor(slot);
    switch (column) {
      case 0: return actor.unit_id;
      case 1: return roster_class_order(actor.class_id);
      case 2: return actor.level;
      case 3: return story_.battle_actor_experience(slot);
      case 4: return actor.hp;
      case 5: return actor.mp;
      case 6: return actor.attack;
      case 7: return actor.spirit;
      case 8: return actor.defense;
      case 9: return actor.agility;
      case 10: return actor.luck;
      default: return 0;
    }
  };
  std::stable_sort(roster_overview_slots_.begin(), roster_overview_slots_.end(),
                   [&value](std::int32_t first, std::int32_t second) {
                     return value(first) > value(second);
                   });
  roster_overview_sort_column_ = column;
  roster_overview_selected_row_ = -1;
  roster_overview_scroll_row_ = 0;
}

void StartupApplication::select_roster_overview_row(
    std::int32_t row) noexcept {
  if (row < 0 || row >= roster_overview_row_count()) return;
  roster_overview_selected_row_ = row;
  keep_roster_overview_selection_visible();
}

void StartupApplication::keep_roster_overview_selection_visible() noexcept {
  const auto maximum = std::max(
      0, roster_overview_row_count() - kRosterOverviewVisibleRows);
  if (roster_overview_selected_row_ < roster_overview_scroll_row_) {
    roster_overview_scroll_row_ = roster_overview_selected_row_;
  } else if (roster_overview_selected_row_ >=
             roster_overview_scroll_row_ + kRosterOverviewVisibleRows) {
    roster_overview_scroll_row_ =
        roster_overview_selected_row_ - kRosterOverviewVisibleRows + 1;
  }
  roster_overview_scroll_row_ =
      std::clamp(roster_overview_scroll_row_, 0, maximum);
}

void StartupApplication::select_roster_overview_faction(
    bool friendly) noexcept {
  if (roster_overview_friendly_ == friendly) return;
  roster_overview_friendly_ = friendly;
  roster_overview_selected_row_ = -1;
  roster_overview_hovered_row_ = -1;
  roster_overview_scroll_row_ = 0;
  rebuild_roster_overview();
}

std::int32_t StartupApplication::hit_test_roster_overview_header(
    std::int32_t x, std::int32_t y) const noexcept {
  if (native_dialog_resource_ != kRosterOverviewDialog) return -1;
  const auto client = native_dialog_client_rect();
  const auto left = client.x + kRosterOverviewListRect.x;
  const auto top = client.y + kRosterOverviewListRect.y + 2;
  if (x < left || x >= left + kRosterOverviewListRect.width - 21 ||
      y < top || y >= top + kRosterOverviewHeaderHeight) {
    return -1;
  }
  const auto widths = roster_column_widths();
  auto right = left;
  for (std::int32_t column = 0; column < kRosterOverviewColumnCount;
       ++column) {
    right += widths[static_cast<std::size_t>(column)];
    if (x < right) return column;
  }
  return -1;
}

std::int32_t StartupApplication::hit_test_roster_overview_row(
    std::int32_t x, std::int32_t y) const noexcept {
  if (native_dialog_resource_ != kRosterOverviewDialog) return -1;
  const auto client = native_dialog_client_rect();
  const auto left = client.x + kRosterOverviewListRect.x;
  const auto row_top = client.y + kRosterOverviewListRect.y + 2 +
                       kRosterOverviewHeaderHeight;
  const auto row_bottom = client.y + kRosterOverviewListRect.y +
                          kRosterOverviewListRect.height - 2;
  if (x < left || x >= left + kRosterOverviewListRect.width - 21 ||
      y < row_top || y >= row_bottom) {
    return -1;
  }
  const auto visible_row = (y - row_top) / kRosterOverviewRowHeight;
  if (visible_row < 0 || visible_row >= kRosterOverviewVisibleRows) return -1;
  const auto row = roster_overview_scroll_row_ + visible_row;
  return row < roster_overview_row_count() ? row : -1;
}

std::int32_t StartupApplication::hit_test_unit_info_tab(
    std::int32_t x, std::int32_t y) const noexcept {
  if (native_dialog_resource_ != kUnitInfoDialog ||
      unit_info_item_detail_open_) return -1;
  const auto client = native_dialog_client_rect();
  const auto local_x = x - client.x - kUnitInfoTabRect.x;
  const auto local_y = y - client.y - kUnitInfoTabRect.y;
  constexpr Rect kTabs[] = {
      {2, 20, 49, 18},
      {51, 20, 49, 18},
      {100, 20, 48, 18},
      {2, 2, 73, 18},
      {75, 2, 73, 18},
  };
  for (std::int32_t tab = 0; tab < static_cast<std::int32_t>(std::size(kTabs));
       ++tab) {
    if (contains(kTabs[tab], local_x, local_y)) return tab;
  }
  return -1;
}

std::int32_t StartupApplication::hit_test_unit_info_item(
    std::int32_t x, std::int32_t y) const noexcept {
  if (native_dialog_resource_ != kUnitInfoDialog || unit_info_page_ != 1 ||
      unit_info_item_detail_open_) {
    return -1;
  }
  // 0x47733C unions controls 1391/1394/1397 with 1401/1400/1402. The item
  // page starts two pixels right and 38 pixels below its resource-1029 tab.
  const auto client = native_dialog_client_rect();
  const auto local_x = x - client.x - kUnitInfoTabRect.x - 2;
  const auto local_y = y - client.y - kUnitInfoTabRect.y - 38;
  for (std::int32_t item = 0; item < 3; ++item) {
    if (contains(kUnitInfoItemHitRects[item], local_x, local_y)) {
      return item;
    }
  }
  return -1;
}

std::int32_t StartupApplication::hit_test_native_dialog_control(
    std::int32_t x, std::int32_t y) const noexcept {
  if (unit_info_item_detail_open_) {
    const auto dialog_x =
        native_item_detail_origin_x_ >= 0
            ? native_item_detail_origin_x_
            : (client_width() - kUnitInfoItemDetailWindowWidth) / 2;
    const auto dialog_y =
        native_item_detail_origin_y_ >= 0
            ? native_item_detail_origin_y_
            : (client_height() - kUnitInfoItemDetailWindowHeight) / 2;
    return contains(
               Rect{dialog_x + kUnitInfoItemDetailConfirmRect.x,
                    dialog_y + kUnitInfoItemDetailConfirmRect.y,
                    kUnitInfoItemDetailConfirmRect.width,
                    kUnitInfoItemDetailConfirmRect.height},
               x, y)
               ? kNativeDialogConfirmControl
               : -1;
  }
  if (item_overview_item_detail_open_) {
    const auto confirm = native_dialog_confirm_rect();
    return contains(confirm, x, y) ? kNativeDialogConfirmControl : -1;
  }
  const auto dialog = native_dialog_rect();
  if (native_dialog_resource_ == kEditorDialog) {
    const auto client = native_dialog_client_rect();
    const auto local_x = x - client.x;
    const auto local_y = y - client.y;
    if (contains(kEditorListRect, local_x, local_y) &&
        editor_hovered_row_ >= 0) {
      return kEditorListControl;
    }
    if (contains(kEditorDecreaseRect, local_x, local_y)) {
      return kEditorDecreaseControl;
    }
    if (contains(kEditorIncreaseRect, local_x, local_y)) {
      return kEditorIncreaseControl;
    }
    if (contains(kEditorResetRect, local_x, local_y)) {
      return kEditorResetControl;
    }
    if (contains(kEditorConfirmRect, local_x, local_y)) {
      return kNativeDialogConfirmControl;
    }
    return -1;
  }
  if (native_dialog_resource_ == kUnitInfoDialog) {
    const auto client = native_dialog_client_rect();
    if (hit_test_unit_info_tab(x, y) >= 0) return kUnitInfoTabControl;
    if (contains(Rect{client.x + kUnitInfoPreviousRect.x,
                      client.y + kUnitInfoPreviousRect.y,
                      kUnitInfoPreviousRect.width,
                      kUnitInfoPreviousRect.height}, x, y)) {
      return kUnitInfoPreviousControl;
    }
    if (contains(Rect{client.x + kUnitInfoNextRect.x,
                      client.y + kUnitInfoNextRect.y,
                      kUnitInfoNextRect.width, kUnitInfoNextRect.height},
                 x, y)) {
      return kUnitInfoNextControl;
    }
    return contains(Rect{client.x + kUnitInfoConfirmRect.x,
                         client.y + kUnitInfoConfirmRect.y,
                         kUnitInfoConfirmRect.width,
                         kUnitInfoConfirmRect.height}, x, y)
               ? kNativeDialogConfirmControl : -1;
  }
  if (native_dialog_resource_ == kRosterOverviewDialog) {
    const auto client = native_dialog_client_rect();
    if (contains(Rect{client.x + kRosterOverviewListRect.x,
                      client.y + kRosterOverviewListRect.y,
                      kRosterOverviewListRect.width,
                      kRosterOverviewListRect.height}, x, y)) {
      return kRosterOverviewListControl;
    }
    if (contains(Rect{client.x + kRosterOverviewFriendlyRect.x,
                      client.y + kRosterOverviewFriendlyRect.y,
                      kRosterOverviewFriendlyRect.width,
                      kRosterOverviewFriendlyRect.height}, x, y)) {
      return kRosterOverviewFriendlyControl;
    }
    if (contains(Rect{client.x + kRosterOverviewEnemyRect.x,
                      client.y + kRosterOverviewEnemyRect.y,
                      kRosterOverviewEnemyRect.width,
                      kRosterOverviewEnemyRect.height}, x, y)) {
      return kRosterOverviewEnemyControl;
    }
    return contains(Rect{client.x + kRosterOverviewConfirmRect.x,
                         client.y + kRosterOverviewConfirmRect.y,
                         kRosterOverviewConfirmRect.width,
                         kRosterOverviewConfirmRect.height}, x, y)
               ? kNativeDialogConfirmControl : -1;
  }
  if (native_dialog_resource_ == kTreasureCatalogDialog) {
    if (treasure_catalog_detail_index_ >= 0) {
      return hit_test_treasure_catalog_detail_confirm(x, y)
                 ? kNativeDialogConfirmControl
                 : -1;
    }
    const auto client = native_dialog_client_rect();
    if (contains(Rect{client.x + kTreasureCatalogConfirmRect.x,
                      client.y + kTreasureCatalogConfirmRect.y,
                      kTreasureCatalogConfirmRect.width,
                      kTreasureCatalogConfirmRect.height},
                 x, y)) {
      return kNativeDialogConfirmControl;
    }
    return hit_test_treasure_catalog_card(x, y) >= 0
               ? kTreasureCatalogCardControl : -1;
  }
  if (native_dialog_resource_ == kTerrainOverviewDialog) {
    const auto local_x = x - dialog.x - kTerrainOverviewClientRect.x;
    const auto local_y = y - dialog.y - kTerrainOverviewClientRect.y;
    if (contains(kTerrainOverviewListRect, local_x, local_y)) {
      return kTerrainOverviewListControl;
    }
    return contains(kTerrainOverviewConfirmRect, local_x, local_y)
               ? kNativeDialogConfirmControl
               : -1;
  }
  if (native_dialog_resource_ == kItemOverviewDialog) {
    if (item_overview_item_detail_open_) {
      return hit_test_treasure_catalog_detail_confirm(x, y)
                 ? kNativeDialogConfirmControl
                 : -1;
    }
    const auto local_x = x - dialog.x - kItemOverviewClientRect.x;
    const auto local_y = y - dialog.y - kItemOverviewClientRect.y;
    if (hit_test_item_overview_tab(x, y) >= 0) {
      return kItemOverviewTabControl;
    }
    const auto list_rect = item_overview_list_rect(item_overview_tab_);
    if (local_x >= list_rect.x &&
        local_x < list_rect.x + list_rect.width &&
        local_y >= list_rect.y &&
        local_y < list_rect.y + list_rect.height) {
      return item_overview_list_control(item_overview_tab_);
    }
    return contains(kItemOverviewConfirmRect, local_x, local_y)
               ? kNativeDialogConfirmControl
               : -1;
  }
  if (native_dialog_resource_ == kVersionInfoDialog) {
    const auto client_x = x - dialog.x - kVersionInfoClientRect.x;
    const auto client_y = y - dialog.y - kVersionInfoClientRect.y;
    return contains(kVersionInfoConfirmRect, client_x, client_y)
               ? kNativeDialogConfirmControl
               : -1;
  }
  if (native_dialog_resource_ == kLoadDialog ||
      native_dialog_resource_ == kSaveDialog) {
    const auto local_x = x - dialog.x - kSaveClientRect.x;
    const auto local_y = y - dialog.y - kSaveClientRect.y;
    if (contains(kSaveListRect, local_x, local_y)) return kSaveListControl;
    return contains(kSaveCancelRect, local_x, local_y) ? 2 : -1;
  }
  if (native_dialog_resource_ == kSaveConfirmDialog) {
    const auto local_x = x - dialog.x - kSaveConfirmClientRect.x;
    const auto local_y = y - dialog.y - kSaveConfirmClientRect.y;
    if (contains(kSaveConfirmYesRect, local_x, local_y)) {
      return kSaveConfirmYesControl;
    }
    if (contains(kSaveConfirmNoRect, local_x, local_y)) {
      return kSaveConfirmNoControl;
    }
    return -1;
  }
  if (native_dialog_resource_ == kSaveNoticeDialog) {
    const auto local_x = x - dialog.x - kSaveNoticeClientRect.x;
    const auto local_y = y - dialog.y - kSaveNoticeClientRect.y;
    return contains(kSaveNoticeOkRect, local_x, local_y)
               ? kSaveNoticeOkControl
               : -1;
  }
  if (native_dialog_resource_ != kEnvironmentDialog) return -1;

  const auto local_x = x - dialog.x - kEnvironmentClientRect.x;
  const auto local_y = y - dialog.y - kEnvironmentClientRect.y;
  if (environment_combo_open_ &&
      local_x >= kEnvironmentComboRect.x &&
      local_x < kEnvironmentComboRect.x + kEnvironmentComboRect.width &&
      local_y >= kEnvironmentComboRect.y + kEnvironmentComboRect.height &&
      local_y < kEnvironmentComboRect.y + kEnvironmentComboRect.height + 62) {
    return kEnvironmentComboControl;
  }
  constexpr std::int32_t controls[] = {
      kEnvironmentConfirmControl, kEnvironmentCancelControl, 1036, 1037, 1038,
      1005, 1006, 1033, 1043, 1035, 1034, 1044, 1040,
      kEnvironmentComboControl};
  for (const auto control_id : controls) {
    if (contains(environment_control_rect(control_id), local_x, local_y)) {
      return control_id;
    }
  }
  return -1;
}

std::int32_t StartupApplication::hit_test_item_overview_tab(
    std::int32_t x, std::int32_t y) const noexcept {
  if (native_dialog_resource_ != kItemOverviewDialog) return -1;
  const auto dialog = native_dialog_rect();
  const auto local_x = x - dialog.x - kItemOverviewClientRect.x;
  const auto local_y = y - dialog.y - kItemOverviewClientRect.y;
  if (local_y < kItemOverviewTabRect.y + 2 ||
      local_y >= kItemOverviewTabRect.y + 2 + kItemOverviewTabHeight) {
    return -1;
  }
  for (std::int32_t tab = 0; tab < 2; ++tab) {
    const auto left = kItemOverviewTabRect.x + 2 + tab * kItemOverviewTabWidth;
    if (local_x >= left && local_x < left + kItemOverviewTabWidth) return tab;
  }
  return -1;
}

std::int32_t StartupApplication::hit_test_item_overview_row(
    std::int32_t x, std::int32_t y) const noexcept {
  if (native_dialog_resource_ != kItemOverviewDialog) return -1;
  const auto dialog = native_dialog_rect();
  const auto local_x = x - dialog.x - kItemOverviewClientRect.x;
  const auto local_y = y - dialog.y - kItemOverviewClientRect.y;
  // 0x4680E7 creates 1457 for the equipment tab and 1003 for the item tab.
  // 0x4682D6 only toggles their visibility, so each ListView keeps its own
  // client width, selection, and scroll position.
  const auto list_rect = item_overview_list_rect(item_overview_tab_);
  // ListView reserves its 17-pixel vertical scrollbar. The remaining client
  // begins with the fixed 16-pixel report header.
  if (local_x < list_rect.x + 1 ||
      local_x >= list_rect.x + list_rect.width - 17) {
    return -1;
  }
  const auto row_top = list_rect.y + 1 +
                       kItemOverviewHeaderHeight;
  const auto row_bottom = list_rect.y + list_rect.height - 1;
  if (local_y < row_top || local_y >= row_bottom) return -1;
  const auto visible_row =
      (local_y - row_top) / kItemOverviewRowHeight;
  if (visible_row < 0 || visible_row >= kItemOverviewVisibleRows) return -1;
  const auto row = item_overview_scroll_row() + visible_row;
  return row < item_overview_row_count() ? row : -1;
}

std::int32_t StartupApplication::hit_test_terrain_overview_row(
    std::int32_t x, std::int32_t y) const noexcept {
  if (native_dialog_resource_ != kTerrainOverviewDialog) return -1;
  const auto dialog = native_dialog_rect();
  const auto local_x = x - dialog.x - kTerrainOverviewClientRect.x;
  const auto local_y = y - dialog.y - kTerrainOverviewClientRect.y;
  if (local_x < kTerrainOverviewListRect.x + 2 ||
      local_x >= kTerrainOverviewListRect.x +
                        kTerrainOverviewListRect.width - 17) {
    return -1;
  }
  const auto row_top = kTerrainOverviewListRect.y + 2 +
                       kTerrainOverviewHeaderHeight;
  const auto row_bottom = kTerrainOverviewListRect.y +
                          kTerrainOverviewListRect.height - 2;
  if (local_y < row_top || local_y >= row_bottom) return -1;
  const auto visible_row =
      (local_y - row_top) / kTerrainOverviewRowHeight;
  if (visible_row < 0 || visible_row >= kTerrainOverviewVisibleRows) {
    return -1;
  }
  const auto row = terrain_overview_scroll_row_ + visible_row;
  return row < kTerrainOverviewRows ? row : -1;
}

void StartupApplication::activate_top_menu_item(std::int32_t root,
                                                std::int32_t index) noexcept {
  std::int32_t count = 0;
  const auto* items = top_menu_items(root, &count);
  if (items == nullptr || index < 0 || index >= count ||
      top_menu_item_state(root, index) != 0 || items[index].command == 0) {
    return;
  }
  const auto command = items[index].command;
  close_top_menu();
  top_menu_hovered_root_ = -1;
  queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
  queued_command_ = command;
  const auto speed = speed_menu_rate(command);
  if (speed != 0) playback_rate_ = speed;
  if (command == 40073) open_native_dialog(kVersionInfoDialog);
  if (command == 107) open_native_dialog(kEnvironmentDialog);
  if (command == 101) open_native_dialog(kSaveDialog);
  if (command == 102) open_native_dialog(kLoadDialog);
  if (command == 40147) open_native_dialog(kItemOverviewDialog);
  if (command == 40150) open_native_dialog(kTerrainOverviewDialog);
  if (command == 40151) open_native_dialog(kTreasureCatalogDialog);
  if (command == 105) open_native_dialog(kRosterOverviewDialog);
  if (command == kSmallMapCommand) {
    if (small_map_open_) {
      close_small_map();
    } else if (story_.scene_mode() == 3) {
      small_map_open_ = true;
      small_map_dragging_ = false;
      small_map_pointer_active_ = false;
      small_map_pointer_window_x_ = -1;
      small_map_pointer_window_y_ = -1;
    }
  }
  if (command == kEditorCommand) open_native_dialog(kEditorDialog);
  if (command == 106 && story_.show_battle_condition()) queued_command_ = 0;
  if (command == 109) story_.end_player_turn();
  if (command == 110) story_.select_next_unacted_friendly();
  if (command == 101 || command == 102) queued_command_ = 0;
}

void StartupApplication::set_pointer(std::int32_t client_x, std::int32_t client_y) noexcept {
  pointer_x_ = client_x;
  pointer_y_ = client_y;
  if (native_item_detail_dragging_) {
    // 0x46E81F converts the captured mouse point to screen coordinates and
    // preserves the original client-relative press offset while dragging.
    native_item_detail_origin_x_ = client_x - native_item_detail_drag_offset_x_;
    native_item_detail_origin_y_ = client_y - native_item_detail_drag_offset_y_;
  }
  if (native_dialog_visible()) {
    if (native_item_detail_visible()) {
      // 0x46E982 enables the parent only after the floating detail closes. While
      // it is open, the parent dialog and its close/tab/list controls are modal.
      native_dialog_close_hovered_ = false;
      native_dialog_hovered_control_ =
          hit_test_native_dialog_control(client_x, client_y);
      item_overview_hovered_tab_ = -1;
      item_overview_hovered_row_ = -1;
      terrain_overview_hovered_row_ = -1;
      treasure_catalog_hovered_index_ = -1;
      roster_overview_hovered_row_ = -1;
      unit_info_hovered_tab_ = -1;
      unit_info_hovered_item_ = -1;
      save_dialog_hovered_row_ = -1;
      environment_combo_hovered_option_ = -1;
      hovered_menu_ = -1;
      pressed_menu_ = -1;
      top_menu_hovered_root_ = -1;
      top_menu_hovered_item_ = -1;
      if (stage_ == Stage::opening_scene) story_.set_pointer(-1, -1);
      return;
    }
    native_dialog_close_hovered_ =
        hit_test_native_dialog_close(client_x, client_y);
    if (native_dialog_close_pressed_ && !native_dialog_close_hovered_) {
      native_dialog_close_pressed_ = false;
    }
    native_dialog_hovered_control_ =
        hit_test_native_dialog_control(client_x, client_y);
    item_overview_hovered_tab_ =
        hit_test_item_overview_tab(client_x, client_y);
    item_overview_hovered_row_ =
        hit_test_item_overview_row(client_x, client_y);
    terrain_overview_hovered_row_ =
        hit_test_terrain_overview_row(client_x, client_y);
    treasure_catalog_hovered_index_ =
        hit_test_treasure_catalog_card(client_x, client_y);
    editor_hovered_row_ = -1;
    if (native_dialog_resource_ == kEditorDialog) {
      const auto client = native_dialog_client_rect();
      const auto local_x = client_x - client.x - kEditorListRect.x;
      const auto local_y = client_y - client.y - kEditorListRect.y;
      const auto row_top = kEditorHeaderHeight;
      if (local_x >= 2 && local_x < kEditorListRect.width - 18 &&
          local_y >= row_top &&
          local_y < row_top + kEditorVisibleRows * kEditorRowHeight) {
        const auto visible_row = (local_y - row_top) / kEditorRowHeight;
        const auto row = editor_scroll_row_ + visible_row;
        if (row < kClassAttackRangeRowCount) editor_hovered_row_ = row;
      }
    }
    roster_overview_hovered_row_ =
        hit_test_roster_overview_row(client_x, client_y);
    unit_info_hovered_tab_ = hit_test_unit_info_tab(client_x, client_y);
    unit_info_hovered_item_ = hit_test_unit_info_item(client_x, client_y);
    if (unit_info_pressed_tab_ >= 0 &&
        unit_info_pressed_tab_ != unit_info_hovered_tab_) {
      unit_info_pressed_tab_ = -1;
    }
    if (native_dialog_resource_ == kTreasureCatalogDialog &&
        treasure_catalog_detail_open()) {
      native_dialog_close_hovered_ = false;
    }
    save_dialog_hovered_row_ = -1;
    if ((native_dialog_resource_ == kLoadDialog ||
         native_dialog_resource_ == kSaveDialog) &&
        native_dialog_hovered_control_ == kSaveListControl) {
      const auto dialog = native_dialog_rect();
      const auto local_y = client_y - dialog.y - kSaveClientRect.y -
                           kSaveListRect.y;
      if (local_y >= 0) {
        const auto row = local_y / 14;
        if (row >= 0 && row < kSaveRowCount) save_dialog_hovered_row_ = row;
      }
    }
    environment_combo_hovered_option_ = -1;
    if (native_dialog_resource_ == kEnvironmentDialog &&
        environment_combo_open_) {
      const auto dialog = native_dialog_rect();
      const auto local_x = client_x - dialog.x - kEnvironmentClientRect.x;
      const auto local_y = client_y - dialog.y - kEnvironmentClientRect.y;
      const auto popup_y =
          kEnvironmentComboRect.y + kEnvironmentComboRect.height + 1;
      if (local_x >= kEnvironmentComboRect.x + 1 &&
          local_x < kEnvironmentComboRect.x +
                        kEnvironmentComboRect.width - 1 &&
          local_y >= popup_y && local_y < popup_y + 60) {
        environment_combo_hovered_option_ = (local_y - popup_y) / 12;
      }
    }
    hovered_menu_ = -1;
    pressed_menu_ = -1;
    top_menu_hovered_root_ = -1;
    top_menu_hovered_item_ = -1;
    if (stage_ == Stage::opening_scene) story_.set_pointer(-1, -1);
    return;
  }
  const auto hovered_root = hit_test_top_menu_root(client_x, client_y);
  top_menu_hovered_root_ = hovered_root;
  if (top_menu_open_root_ >= 0) {
    if (hovered_root >= 0 && hovered_root < kTopMenuCount) {
      top_menu_open_root_ = hovered_root;
      top_menu_hovered_item_ = -1;
    } else {
      top_menu_hovered_item_ =
          hit_test_top_menu_item(top_menu_open_root_, client_x, client_y);
    }
  } else {
    top_menu_hovered_item_ = -1;
  }

  const bool top_menu_captures = top_menu_open_root_ >= 0 || hovered_root >= 0;
  if (stage_ == Stage::opening_scene && !top_menu_captures) {
    story_.set_pointer(client_x, client_y);
  } else if (stage_ == Stage::opening_scene) {
    story_.set_pointer(-1, -1);
  }
  hovered_menu_ = hit_test_menu(client_x, client_y);
  if (pressed_menu_ >= 0 && pressed_menu_ != hovered_menu_) {
    pressed_menu_ = -1;
  }
}

void StartupApplication::set_screen_pointer(std::int32_t screen_x,
                                            std::int32_t screen_y) noexcept {
  pointer_screen_x_ = screen_x;
  pointer_screen_y_ = screen_y;
  story_.set_screen_pointer(screen_x, screen_y);
}

void StartupApplication::set_screen_metrics(std::int32_t width,
                                            std::int32_t height,
                                            std::int32_t window_x,
                                            std::int32_t window_y) noexcept {
  screen_width_ = std::max(1, width);
  screen_height_ = std::max(1, height);
  screen_window_x_ = window_x;
  screen_window_y_ = window_y;
  story_.set_screen_metrics(
      screen_width_, screen_height_, window_x + client_origin_x(),
      window_y + client_origin_y());
}

void StartupApplication::set_host_viewport(std::int32_t width,
                                           std::int32_t height) noexcept {
  host_viewport_width_ = std::max(0, width);
  host_viewport_height_ = std::max(0, height);
  sync_client_surface();
}

void StartupApplication::place_native_item_detail_at_pointer() noexcept {
  const bool unit_info_detail = unit_info_item_detail_open_;
  const bool item_overview_detail = item_overview_item_detail_open_;
  const bool treasure_detail = treasure_catalog_detail_index_ >= 0;
  if (!unit_info_detail && !item_overview_detail && !treasure_detail) return;

  const auto detail_width = unit_info_detail
                                ? kUnitInfoItemDetailWindowWidth
                                : kTreasureDetailWindowWidth;
  const auto detail_height = unit_info_detail
                                 ? kUnitInfoItemDetailWindowHeight
                                 : kTreasureDetailWindowHeight;
  const auto screen_width = screen_width_ > 0 ? screen_width_ : window_width();
  const auto screen_height =
      screen_height_ > 0 ? screen_height_ : window_height();
  const auto screen_pointer_x =
      pointer_screen_x_ >= 0
          ? pointer_screen_x_
          : screen_window_x_ + client_origin_x() + pointer_x_;
  const auto screen_pointer_y =
      pointer_screen_y_ >= 0
          ? pointer_screen_y_
          : screen_window_y_ + client_origin_y() + pointer_y_;

  // 0x46F9BA anchors the floating detail window at the physical cursor. It
  // unfolds to the left on the right half of the desktop and maps its vertical
  // cursor position through the 224-pixel window height before clamping.
  auto origin_x = screen_pointer_x;
  if (screen_width / 2 < screen_pointer_x) {
    origin_x -= detail_width;
  }
  const auto scaled_y = static_cast<std::int32_t>(
      (static_cast<std::int64_t>(screen_pointer_y) * detail_height +
       screen_height / 2) /
      screen_height);
  auto origin_y = screen_pointer_y - scaled_y;
  origin_y = std::clamp(origin_y, 0, std::max(0, screen_height - detail_height));

  // The reverse-engineered routine receives desktop coordinates. The shared
  // surface exposes the result in its top-level client coordinate system.
  native_item_detail_origin_x_ =
      origin_x - screen_window_x_ - client_origin_x();
  native_item_detail_origin_y_ =
      origin_y - screen_window_y_ - client_origin_y();
}

bool StartupApplication::native_item_detail_visible() const noexcept {
  return unit_info_item_detail_open_ ||
         (native_dialog_resource_ == kItemOverviewDialog &&
          item_overview_item_detail_open_) ||
         (native_dialog_resource_ == kTreasureCatalogDialog &&
          treasure_catalog_detail_index_ >= 0);
}

bool StartupApplication::dismiss_native_item_detail() noexcept {
  if (!native_item_detail_visible()) return false;
  // 0x46E81F forwards the detail window's right-button path as WM_COMMAND(2).
  apply_native_dialog_control(kNativeDialogConfirmControl);
  return true;
}

bool StartupApplication::native_dialog_pointer_secondary() noexcept {
  if (!native_dialog_visible()) return false;
  if (native_item_detail_visible()) return dismiss_native_item_detail();
  if (native_dialog_resource_ != kItemOverviewDialog) return false;
  if (item_overview_hovered_row_ < 0) return false;
  select_item_overview_row(item_overview_hovered_row_);
  open_item_overview_item_detail(item_overview_hovered_row_);
  return true;
}

Rect StartupApplication::native_item_detail_rect() const noexcept {
  if (unit_info_item_detail_open_) {
    const auto x = native_item_detail_origin_x_ >= 0
                       ? native_item_detail_origin_x_
                       : (client_width() - kUnitInfoItemDetailWindowWidth) / 2;
    const auto y = native_item_detail_origin_y_ >= 0
                       ? native_item_detail_origin_y_
                       : (client_height() - kUnitInfoItemDetailWindowHeight) / 2;
    return {x, y, kUnitInfoItemDetailWindowWidth,
            kUnitInfoItemDetailWindowHeight};
  }
  if (native_dialog_resource_ == kTreasureCatalogDialog &&
      treasure_catalog_detail_index_ >= 0) {
    const auto x = native_item_detail_origin_x_ >= 0
                       ? native_item_detail_origin_x_
                       : (client_width() - kTreasureDetailWindowWidth) / 2;
    const auto y = native_item_detail_origin_y_ >= 0
                       ? native_item_detail_origin_y_
                       : (client_height() - kTreasureDetailWindowHeight) / 2;
    return {x, y, kTreasureDetailWindowWidth, kTreasureDetailWindowHeight};
  }
  if (native_dialog_resource_ == kItemOverviewDialog &&
      item_overview_item_detail_open_) {
    const auto x = native_item_detail_origin_x_ >= 0
                       ? native_item_detail_origin_x_
                       : (client_width() - kTreasureDetailWindowWidth) / 2;
    const auto y = native_item_detail_origin_y_ >= 0
                       ? native_item_detail_origin_y_
                       : (client_height() - kTreasureDetailWindowHeight) / 2;
    return {x, y, kTreasureDetailWindowWidth, kTreasureDetailWindowHeight};
  }
  return {};
}

void StartupApplication::pointer_down() noexcept {
  if (small_map_pointer_active_ && small_map_visible()) {
    if (small_map_close_hovered_) {
      small_map_close_pressed_ = true;
      return;
    }
    const auto client = small_map_client_rect();
    if (contains(client, small_map_pointer_window_x_,
                 small_map_pointer_window_y_)) {
      small_map_dragging_ = true;
      small_map_drag_pointer_x_ = small_map_pointer_window_x_;
      small_map_drag_pointer_y_ = small_map_pointer_window_y_;
      small_map_drag_viewport_x_ =
          std::clamp(story_.battle_camera_x() / kSmallMapCameraScale, 0,
                     std::max(0, client.width -
                                     std::min(client.width,
                                              kStartupClientWidth /
                                                  kSmallMapCameraScale)));
      small_map_drag_viewport_y_ =
          std::clamp(story_.battle_camera_y() / kSmallMapCameraScale, 0,
                     std::max(0, client.height -
                                     std::min(client.height,
                                              400 / kSmallMapCameraScale)));
    }
    return;
  }
  if (native_dialog_visible()) {
    if (native_item_detail_visible()) {
      const auto detail = native_item_detail_rect();
      const auto confirm = native_dialog_confirm_rect();
      if (!contains(detail, pointer_x_, pointer_y_)) {
        native_dialog_pressed_control_ = -1;
        native_dialog_close_pressed_ = false;
        return;
      }
      if (!contains(confirm, pointer_x_, pointer_y_)) {
        // 0x46E81F captures the floating detail window on left-button down.
        native_item_detail_dragging_ = true;
        native_item_detail_drag_offset_x_ = pointer_x_ - detail.x;
        native_item_detail_drag_offset_y_ = pointer_y_ - detail.y;
        native_dialog_pressed_control_ = -1;
        native_dialog_close_pressed_ = false;
        return;
      }
      native_dialog_pressed_control_ = kNativeDialogConfirmControl;
      native_dialog_close_pressed_ = false;
      return;
    }
    if (native_dialog_close_hovered_) {
      native_dialog_close_pressed_ = true;
      native_dialog_pressed_control_ = -1;
      return;
    }
    if (native_dialog_resource_ == kEnvironmentDialog &&
        environment_combo_open_ &&
        native_dialog_hovered_control_ != kEnvironmentComboControl) {
      environment_combo_open_ = false;
      environment_combo_hovered_option_ = -1;
      native_dialog_pressed_control_ = -1;
      return;
    }
    if (native_dialog_resource_ == kUnitInfoDialog &&
        unit_info_hovered_tab_ >= 0) {
      unit_info_pressed_tab_ = unit_info_hovered_tab_;
      native_dialog_pressed_control_ = kUnitInfoTabControl;
      return;
    }
    if (native_dialog_resource_ == kUnitInfoDialog &&
        !unit_info_item_detail_open_ && unit_info_page_ == 1 &&
        unit_info_hovered_item_ >= 0) {
      unit_info_pressed_item_ = unit_info_hovered_item_;
      native_dialog_pressed_control_ = -1;
      return;
    }
    if (native_dialog_resource_ == kRosterOverviewDialog) {
      const auto column =
          hit_test_roster_overview_header(pointer_x_, pointer_y_);
      if (column >= 0) {
        sort_roster_overview(column);
        native_dialog_pressed_control_ = -1;
        return;
      }
    }
    native_dialog_pressed_control_ = native_dialog_hovered_control_;
    return;
  }
  if (top_menu_open_root_ >= 0) {
    if (top_menu_hovered_root_ >= 0 &&
        top_menu_hovered_root_ < kTopMenuCount) {
      top_menu_open_root_ = top_menu_hovered_root_;
      top_menu_hovered_item_ = -1;
      top_menu_pressed_item_ = -1;
      return;
    }
    const auto hovered = top_menu_hovered_item_;
    if (hovered >= 0) {
      std::int32_t count = 0;
      const auto* items = top_menu_items(top_menu_open_root_, &count);
      if (items != nullptr && hovered < count &&
          top_menu_item_state(top_menu_open_root_, hovered) == 0) {
        top_menu_pressed_item_ = hovered;
      }
    }
    return;
  }
  if (top_menu_hovered_root_ >= 0) {
    if (top_menu_hovered_root_ < kTopMenuCount) {
      top_menu_open_root_ = top_menu_hovered_root_;
    }
    return;
  }
  if (stage_ == Stage::opening_scene) {
    story_.pointer_down();
    return;
  }
  if (hovered_menu_ >= 0) {
    pressed_menu_ = hovered_menu_;
  }
}

void StartupApplication::pointer_up() noexcept {
  if (small_map_pointer_active_ || small_map_dragging_ ||
      small_map_close_pressed_) {
    const bool close =
        small_map_close_pressed_ && small_map_close_hovered_;
    small_map_dragging_ = false;
    small_map_close_pressed_ = false;
    if (close) close_small_map();
    return;
  }
  if (native_dialog_visible()) {
    if (native_item_detail_dragging_) {
      // 0x46E81F restores the previous cursor and releases mouse capture.
      native_item_detail_dragging_ = false;
      native_dialog_pressed_control_ = -1;
      return;
    }
    const bool close_pressed = native_dialog_close_pressed_;
    const bool close_hovered = native_dialog_close_hovered_;
    native_dialog_close_pressed_ = false;
    if (close_pressed && close_hovered) {
      if (native_dialog_resource_ == kEnvironmentDialog) {
        apply_native_dialog_control(kEnvironmentCancelControl);
      } else if (native_dialog_resource_ == kLoadDialog ||
                 native_dialog_resource_ == kSaveDialog) {
        apply_native_dialog_control(2);
      } else if (native_dialog_resource_ == kItemOverviewDialog) {
        apply_native_dialog_control(kNativeDialogConfirmControl);
      } else if (native_dialog_resource_ == kTerrainOverviewDialog) {
        apply_native_dialog_control(kNativeDialogConfirmControl);
      } else if (native_dialog_resource_ == kTreasureCatalogDialog) {
        apply_native_dialog_control(kNativeDialogConfirmControl);
      } else if (native_dialog_resource_ == kRosterOverviewDialog) {
        apply_native_dialog_control(kNativeDialogConfirmControl);
      } else if (native_dialog_resource_ == kUnitInfoDialog) {
        close_native_top_dialog();
      } else {
        close_native_dialog();
      }
      return;
    }
    if (native_dialog_resource_ == kUnitInfoDialog &&
        unit_info_pressed_tab_ >= 0) {
      if (unit_info_pressed_tab_ == unit_info_hovered_tab_) {
        unit_info_page_ = unit_info_pressed_tab_;
        unit_info_hovered_item_ = -1;
        queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      }
      unit_info_pressed_tab_ = -1;
      native_dialog_pressed_control_ = -1;
      return;
    }
    if (native_dialog_resource_ == kUnitInfoDialog &&
        unit_info_pressed_item_ >= 0) {
      const auto item = unit_info_pressed_item_;
      const auto hovered_item = unit_info_hovered_item_;
      unit_info_pressed_item_ = -1;
      if (item == hovered_item) open_unit_info_item_detail(item);
      return;
    }
    const auto pressed = native_dialog_pressed_control_;
    const auto hovered = native_dialog_hovered_control_;
    native_dialog_pressed_control_ = -1;
    if (native_dialog_resource_ == kVersionInfoDialog &&
        pressed == kNativeDialogConfirmControl &&
        hovered == kNativeDialogConfirmControl) {
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      queued_command_ = kNativeDialogConfirmControl;
      close_native_dialog();
      return;
    }
    if (native_dialog_resource_ == kEnvironmentDialog && pressed >= 0 &&
        pressed == hovered) {
      apply_native_dialog_control(pressed);
    }
    if ((native_dialog_resource_ == kLoadDialog ||
         native_dialog_resource_ == kSaveDialog ||
         native_dialog_resource_ == kSaveConfirmDialog ||
         native_dialog_resource_ == kSaveNoticeDialog ||
         native_dialog_resource_ == kItemOverviewDialog ||
         native_dialog_resource_ == kTerrainOverviewDialog ||
         native_dialog_resource_ == kTreasureCatalogDialog ||
         native_dialog_resource_ == kRosterOverviewDialog ||
         native_dialog_resource_ == kUnitInfoDialog ||
         native_dialog_resource_ == kEditorDialog) &&
        pressed >= 0 && pressed == hovered) {
      apply_native_dialog_control(pressed);
    }
    return;
  }
  if (top_menu_open_root_ >= 0) {
    const auto root = top_menu_open_root_;
    const auto pressed = top_menu_pressed_item_;
    const auto hovered = top_menu_hovered_item_;
    top_menu_pressed_item_ = -1;
    if (pressed >= 0 && pressed == hovered) {
      activate_top_menu_item(root, pressed);
      return;
    }
    if (top_menu_hovered_root_ < 0 && hovered < 0) {
      close_top_menu();
    }
    return;
  }
  if (stage_ == Stage::opening_scene) {
    story_.pointer_up();
    return;
  }
  const std::int32_t pressed = pressed_menu_;
  pressed_menu_ = -1;
  if (pressed < 0 || pressed != hovered_menu_) {
    return;
  }

  // Resource 193 sends its normal BN_CLICKED path. The shared UI-sound wrapper
  // is 0x465392 and sound id zero is the native button effect.
  queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
  queued_command_ = kApplicationMenuCommands[pressed];
  if (queued_command_ == 1028) {
    open_native_dialog(kLoadDialog);
    return;
  }
  if (queued_command_ == 1027) {
    queue_audio({AudioCommand::Type::stop_music, nullptr, -1, false});
    menu_visible_ = false;
    hovered_menu_ = -1;
    stage_ = Stage::opening_scene;
    story_.start(now_ms_);
    top_menu_enabled_ = true;
  }
}

void StartupApplication::pointer_double_click() noexcept {
  if (native_dialog_resource_ != kRosterOverviewDialog) return;
  const auto row = roster_overview_hovered_row_;
  if (row < 0 || row >= roster_overview_row_count()) return;
  queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
  open_unit_info_from_roster(row);
}

void StartupApplication::select_editor_row(std::int32_t row) noexcept {
  if (row < 0 || row >= kClassAttackRangeRowCount) return;
  editor_selected_row_ = row;
  keep_editor_selection_visible();
}

void StartupApplication::keep_editor_selection_visible() noexcept {
  if (editor_selected_row_ < 0) return;
  const auto maximum =
      std::max(0, kClassAttackRangeRowCount - kEditorVisibleRows);
  if (editor_selected_row_ < editor_scroll_row_) {
    editor_scroll_row_ = editor_selected_row_;
  } else if (editor_selected_row_ >=
             editor_scroll_row_ + kEditorVisibleRows) {
    editor_scroll_row_ =
        editor_selected_row_ - kEditorVisibleRows + 1;
  }
  editor_scroll_row_ = std::clamp(editor_scroll_row_, 0, maximum);
}

void StartupApplication::adjust_editor_attack_range(
    std::int32_t delta) noexcept {
  if (editor_selected_row_ < 0 ||
      editor_selected_row_ >= kClassAttackRangeRowCount) {
    return;
  }
  const auto current = story_.class_attack_range(editor_selected_row_);
  story_.set_class_attack_range(
      editor_selected_row_, std::clamp(current + delta, 0, 20));
}

void StartupApplication::reset_editor_attack_ranges() noexcept {
  story_.reset_class_attack_ranges();
}

void StartupApplication::apply_native_dialog_control(
    std::int32_t control_id) noexcept {
  if (unit_info_item_detail_open_) {
    if (control_id == kNativeDialogConfirmControl) {
      close_unit_info_item_detail();
    }
    return;
  }
  if (item_overview_item_detail_open_) {
    if (control_id == kNativeDialogConfirmControl) {
      close_item_overview_item_detail();
    }
    return;
  }
  if (native_dialog_resource_ == kEditorDialog) {
    if (control_id == kNativeDialogConfirmControl) {
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      close_native_dialog();
      return;
    }
    if (control_id == kEditorListControl) {
      select_editor_row(editor_hovered_row_);
      return;
    }
    if (control_id == kEditorDecreaseControl) {
      adjust_editor_attack_range(-1);
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      return;
    }
    if (control_id == kEditorIncreaseControl) {
      adjust_editor_attack_range(1);
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      return;
    }
    if (control_id == kEditorResetControl) {
      reset_editor_attack_ranges();
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      return;
    }
    return;
  }
  if (native_dialog_resource_ == kUnitInfoDialog) {
    if (control_id == kNativeDialogConfirmControl) {
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      close_native_top_dialog();
      return;
    }
    if (control_id == kUnitInfoPreviousControl &&
        unit_info_can_previous()) {
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      select_unit_info_roster_row(unit_info_roster_row_ - 1);
      return;
    }
    if (control_id == kUnitInfoNextControl && unit_info_can_next()) {
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      select_unit_info_roster_row(unit_info_roster_row_ + 1);
      return;
    }
    return;
  }
  if (native_dialog_resource_ == kRosterOverviewDialog) {
    if (control_id == kNativeDialogConfirmControl) {
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      close_native_dialog();
      return;
    }
    if (control_id == kRosterOverviewFriendlyControl ||
        control_id == kRosterOverviewEnemyControl) {
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      select_roster_overview_faction(
          control_id == kRosterOverviewFriendlyControl);
      return;
    }
    if (control_id == kRosterOverviewListControl) {
      select_roster_overview_row(roster_overview_hovered_row_);
      return;
    }
    return;
  }
  if (native_dialog_resource_ == kTreasureCatalogDialog) {
    if (control_id == kNativeDialogConfirmControl) {
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      if (treasure_catalog_detail_index_ >= 0) {
        treasure_catalog_detail_index_ = -1;
        native_item_detail_origin_x_ = -1;
        native_item_detail_origin_y_ = -1;
        native_item_detail_dragging_ = false;
        native_item_detail_drag_offset_x_ = 0;
        native_item_detail_drag_offset_y_ = 0;
        native_dialog_hovered_control_ = -1;
        native_dialog_pressed_control_ = -1;
      } else {
        close_native_dialog();
      }
      return;
    }
    if (control_id == kTreasureCatalogCardControl &&
        treasure_catalog_hovered_index_ >= 0) {
      treasure_catalog_detail_index_ = treasure_catalog_hovered_index_;
      place_native_item_detail_at_pointer();
      native_dialog_hovered_control_ = -1;
      return;
    }
    return;
  }
  if (native_dialog_resource_ == kTerrainOverviewDialog) {
    if (control_id == kNativeDialogConfirmControl) {
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      close_native_dialog();
      return;
    }
    if (control_id == kTerrainOverviewListControl) {
      select_terrain_overview_row(terrain_overview_hovered_row_);
      return;
    }
    return;
  }
  if (native_dialog_resource_ == kItemOverviewDialog) {
    if (control_id == kNativeDialogConfirmControl) {
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      close_native_dialog();
      return;
    }
    if (control_id == kItemOverviewTabControl) {
      if (item_overview_hovered_tab_ < 0 ||
          item_overview_hovered_tab_ == item_overview_tab_) {
        return;
      }
      item_overview_tab_ = item_overview_hovered_tab_;
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      return;
    }
    if (is_item_overview_list_control(control_id)) {
      // 0x4652B9 dispatches the overview list's secondary-button action to
      // controller vtable +0x38 (0x467721). A normal ListView left click only
      // changes selection; opening resource 167 is not part of BN_CLICKED.
      select_item_overview_row(item_overview_hovered_row_);
      return;
    }
    return;
  }
  if (native_dialog_resource_ == kLoadDialog ||
      native_dialog_resource_ == kSaveDialog) {
    if (control_id == 2) {
      pending_save_action_ = 0;
      pending_save_slot_ = -1;
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      close_native_dialog();
      return;
    }
    if (control_id == kSaveListControl && save_dialog_hovered_row_ >= 0) {
      const auto row = save_dialog_hovered_row_;
      const auto repeated = row == last_save_click_row_ &&
                            now_ms_ - last_save_click_ms_ <= 500;
      save_dialog_selected_row_ = row;
      last_save_click_row_ = row;
      last_save_click_ms_ = now_ms_;
      if (repeated) {
        pending_save_action_ =
            native_dialog_resource_ == kSaveDialog ? 101 : 102;
        pending_save_slot_ = row;
        native_dialog_resource_ = kSaveConfirmDialog;
        native_dialog_hovered_control_ = -1;
        native_dialog_pressed_control_ = -1;
        save_dialog_hovered_row_ = -1;
        queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      }
      return;
    }
  }
  if (native_dialog_resource_ == kSaveConfirmDialog) {
    if (control_id == kSaveConfirmNoControl) {
      native_dialog_resource_ =
          pending_save_action_ == 101 ? kSaveDialog : kLoadDialog;
      native_dialog_hovered_control_ = -1;
      native_dialog_pressed_control_ = -1;
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      return;
    }
    if (control_id == kSaveConfirmYesControl) {
      queued_command_ = pending_save_action_;
      close_native_dialog();
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      return;
    }
  }
  if (native_dialog_resource_ == kSaveNoticeDialog) {
    if (control_id == kSaveNoticeOkControl) {
      pending_save_action_ = 0;
      pending_save_slot_ = -1;
      close_native_dialog();
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
    }
    return;
  }
  if (native_dialog_resource_ != kEnvironmentDialog) return;
  switch (control_id) {
    case kEnvironmentConfirmControl:
      environment_settings_ = environment_draft_;
      story_.set_environment_behavior(
          environment_settings_.keep_dialogue_open,
          environment_settings_.message_speed,
          environment_settings_.movement_speed);
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      if (!environment_settings_.music) {
        queue_audio({AudioCommand::Type::stop_music, nullptr, -1, false});
      }
      queued_command_ = kEnvironmentConfirmControl;
      close_native_dialog();
      return;
    case kEnvironmentCancelControl:
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      queued_command_ = kEnvironmentCancelControl;
      close_native_dialog();
      return;
    case 1036: environment_draft_.music = !environment_draft_.music; return;
    case 1037: environment_draft_.sound = !environment_draft_.sound; return;
    case 1038:
      environment_draft_.auto_maximize = !environment_draft_.auto_maximize;
      return;
    case 1005:
      environment_draft_.auto_minimap = !environment_draft_.auto_minimap;
      return;
    case 1006:
      environment_draft_.keep_dialogue_open =
          !environment_draft_.keep_dialogue_open;
      return;
    case 1035: environment_draft_.message_speed = 0; return;
    case 1043: environment_draft_.message_speed = 1; return;
    case 1033: environment_draft_.message_speed = 2; return;
    case 1034: environment_draft_.movement_speed = 0; return;
    case 1044: environment_draft_.movement_speed = 1; return;
    case 1040: environment_draft_.movement_speed = 2; return;
    case kEnvironmentComboControl:
      if (environment_combo_open_) {
        if (environment_combo_hovered_option_ >= 0 &&
            environment_combo_hovered_option_ < 5) {
          environment_draft_.dialogue_pattern =
              environment_combo_hovered_option_;
        }
        environment_combo_open_ = false;
        environment_combo_hovered_option_ = -1;
      } else {
        environment_combo_open_ = true;
      }
      return;
    default:
      return;
  }
}

std::int32_t StartupApplication::item_overview_row_count() const noexcept {
  // 0x467F2E builds the equipment report from the three equipment-slot groups.
  // 0x468028 builds the consumable report from item ids 87..103. 0x40DB3E maps
  // each id to common +0x26B and retains the row only when its stock is nonzero.
  // Neither view is the full item catalog.
  if (item_overview_tab_ == 1) {
    std::int32_t count = 0;
    for (std::int32_t index = 0; index < kItemOverviewConsumableCount;
         ++index) {
      if (story_.consumable_stock(kItemOverviewConsumableFirstItem + index) != 0) {
        ++count;
      }
    }
    return count;
  }
  std::int32_t count = 0;
  for (std::int32_t slot = 0; slot < 3; ++slot) {
    const auto item_offset = 0x2e + slot * 3;
    for (std::int32_t identity = 0; identity < 0xae; ++identity) {
      if (story_.character_byte(identity, 0x2a) != 0) continue;
      const auto item = story_.character_byte(identity, item_offset);
      if (item >= 0 && item != 0xff) ++count;
    }
  }
  return count;
}

StartupApplication::ItemOverviewRecord StartupApplication::item_overview_record(
    std::int32_t row) const noexcept {
  if (row < 0 || row >= item_overview_row_count()) return {};
  if (item_overview_tab_ == 1) {
    std::int32_t current = 0;
    for (std::int32_t index = 0; index < kItemOverviewConsumableCount;
         ++index) {
      const auto item = kItemOverviewConsumableFirstItem + index;
      if (story_.consumable_stock(item) == 0) continue;
      if (current++ == row) return {item, -1, 0, 0};
    }
    return {};
  }

  // 0x466D5D iterates slot group first and character identity second. Bytes
  // 0/2/3 of each 12-byte record are item id, level and experience.
  std::int32_t current = 0;
  for (std::int32_t slot = 0; slot < 3; ++slot) {
    const auto item_offset = 0x2e + slot * 3;
    for (std::int32_t identity = 0; identity < 0xae; ++identity) {
      if (story_.character_byte(identity, 0x2a) != 0) continue;
      const auto item = story_.character_byte(identity, item_offset);
      if (item < 0 || item == 0xff) continue;
      if (current++ == row) {
        return {item, identity,
                story_.character_byte(identity, item_offset + 1),
                story_.character_byte(identity, item_offset + 2)};
      }
    }
  }
  return {};
}

std::int32_t StartupApplication::item_overview_row_item(
    std::int32_t row) const noexcept {
  return item_overview_record(row).item_id;
}

std::int32_t StartupApplication::item_overview_row_owner(
    std::int32_t row) const noexcept {
  return item_overview_record(row).owner;
}

std::int32_t StartupApplication::item_overview_row_level(
    std::int32_t row) const noexcept {
  return item_overview_record(row).level;
}

std::int32_t StartupApplication::item_overview_row_experience(
    std::int32_t row) const noexcept {
  return item_overview_record(row).experience;
}

void StartupApplication::select_item_overview_row(std::int32_t row) noexcept {
  if (row < 0 || row >= item_overview_row_count()) return;
  item_overview_selected_rows_[item_overview_tab_] = row;
  keep_item_overview_selection_visible();
}

void StartupApplication::keep_item_overview_selection_visible() noexcept {
  const auto maximum = std::max(
      0, item_overview_row_count() - kItemOverviewVisibleRows);
  const auto tab = item_overview_tab_;
  const auto selected = item_overview_selected_rows_[tab];
  if (selected < item_overview_scroll_rows_[tab]) {
    item_overview_scroll_rows_[tab] = selected;
  } else if (selected >=
             item_overview_scroll_rows_[tab] + kItemOverviewVisibleRows) {
    item_overview_scroll_rows_[tab] =
        selected - kItemOverviewVisibleRows + 1;
  }
  item_overview_scroll_rows_[tab] =
      std::clamp(item_overview_scroll_rows_[tab], 0, maximum);
}

void StartupApplication::open_item_overview_item_detail(
    std::int32_t row) noexcept {
  if (native_dialog_resource_ != kItemOverviewDialog) return;
  const auto record = item_overview_record(row);
  if (record.item_id < 0) return;
  select_item_overview_row(row);

  item_overview_item_detail_open_ = true;
  item_overview_item_detail_item_id_ = record.item_id;
  item_overview_item_detail_level_ = record.level;
  item_overview_item_detail_experience_ = record.experience;
  native_item_detail_origin_x_ = -1;
  native_item_detail_origin_y_ = -1;
  native_item_detail_dragging_ = false;
  native_item_detail_drag_offset_x_ = 0;
  native_item_detail_drag_offset_y_ = 0;
  place_native_item_detail_at_pointer();
  set_pointer(pointer_x_, pointer_y_);
}

void StartupApplication::close_item_overview_item_detail() noexcept {
  if (!item_overview_item_detail_open_) return;
  item_overview_item_detail_open_ = false;
  item_overview_item_detail_item_id_ = -1;
  item_overview_item_detail_level_ = -1;
  item_overview_item_detail_experience_ = -1;
  native_item_detail_origin_x_ = -1;
  native_item_detail_origin_y_ = -1;
  native_item_detail_dragging_ = false;
  native_item_detail_drag_offset_x_ = 0;
  native_item_detail_drag_offset_y_ = 0;
  native_dialog_hovered_control_ = -1;
  native_dialog_pressed_control_ = -1;
  set_pointer(pointer_x_, pointer_y_);
}

void StartupApplication::select_terrain_overview_row(
    std::int32_t row) noexcept {
  if (row < 0 || row >= kTerrainOverviewRows) return;
  terrain_overview_selected_row_ = row;
  keep_terrain_overview_selection_visible();
}

void StartupApplication::keep_terrain_overview_selection_visible() noexcept {
  const auto maximum = std::max(
      0, kTerrainOverviewRows - kTerrainOverviewVisibleRows);
  if (terrain_overview_selected_row_ < terrain_overview_scroll_row_) {
    terrain_overview_scroll_row_ = terrain_overview_selected_row_;
  } else if (terrain_overview_selected_row_ >=
             terrain_overview_scroll_row_ + kTerrainOverviewVisibleRows) {
    terrain_overview_scroll_row_ =
        terrain_overview_selected_row_ - kTerrainOverviewVisibleRows + 1;
  }
  terrain_overview_scroll_row_ =
      std::clamp(terrain_overview_scroll_row_, 0, maximum);
}

std::int32_t StartupApplication::hit_test_treasure_catalog_card(
    std::int32_t x, std::int32_t y) const noexcept {
  if (native_dialog_resource_ != kTreasureCatalogDialog ||
      treasure_catalog_detail_index_ >= 0) {
    return -1;
  }
  const auto client = native_dialog_client_rect();
  const auto local_x = x - client.x;
  const auto local_y = y - client.y;
  if (local_x < 0 || local_y < 0 ||
      local_x >= kTreasureCatalogColumns * kTreasureCatalogCardWidth ||
      local_y >= kTreasureCatalogVisibleRows * kTreasureCatalogCardHeight) {
    return -1;
  }
  const auto column = local_x / kTreasureCatalogCardWidth;
  const auto row = local_y / kTreasureCatalogCardHeight;
  const auto index = (treasure_catalog_scroll_row_ + row) *
                         kTreasureCatalogColumns + column;
  return index >= 0 && index < kTreasureCatalogEntryCount ? index : -1;
}

bool StartupApplication::hit_test_treasure_catalog_detail_confirm(
    std::int32_t x, std::int32_t y) const noexcept {
  const bool treasure_detail =
      native_dialog_resource_ == kTreasureCatalogDialog &&
      treasure_catalog_detail_index_ >= 0;
  const bool item_overview_detail =
      native_dialog_resource_ == kItemOverviewDialog &&
      item_overview_item_detail_open_;
  if (!treasure_detail && !item_overview_detail) {
    return false;
  }
  const auto origin_x = native_item_detail_origin_x_ >= 0
                            ? native_item_detail_origin_x_
                            : (client_width() - kTreasureDetailWindowWidth) / 2;
  const auto origin_y = native_item_detail_origin_y_ >= 0
                            ? native_item_detail_origin_y_
                            : (client_height() - kTreasureDetailWindowHeight) / 2;
  const Rect confirm{
      origin_x + kTreasureDetailClientRect.x + kTreasureDetailConfirmRect.x,
      origin_y + kTreasureDetailClientRect.y + kTreasureDetailConfirmRect.y,
      kTreasureDetailConfirmRect.width, kTreasureDetailConfirmRect.height};
  return contains(confirm, x, y);
}

bool StartupApplication::scroll_native_dialog(std::int32_t direction) noexcept {
  if (direction == 0) {
    return false;
  }
  const auto step = direction < 0 ? -1 : 1;
  if (native_dialog_resource_ == kEditorDialog) {
    const auto maximum =
        std::max(0, kClassAttackRangeRowCount - kEditorVisibleRows);
    editor_scroll_row_ =
        std::clamp(editor_scroll_row_ + step, 0, maximum);
    return true;
  }
  if (native_dialog_resource_ == kItemOverviewDialog) {
    if (item_overview_item_detail_open_) return true;
    const auto maximum = std::max(
        0, item_overview_row_count() - kItemOverviewVisibleRows);
    const auto tab = item_overview_tab_;
    item_overview_scroll_rows_[tab] =
        std::clamp(item_overview_scroll_rows_[tab] + step, 0, maximum);
    return true;
  }
  if (native_dialog_resource_ == kTerrainOverviewDialog) {
    const auto maximum = std::max(
        0, kTerrainOverviewRows - kTerrainOverviewVisibleRows);
    terrain_overview_scroll_row_ =
        std::clamp(terrain_overview_scroll_row_ + step, 0, maximum);
    return true;
  }
  if (native_dialog_resource_ == kTreasureCatalogDialog) {
    if (treasure_catalog_detail_index_ >= 0) return true;
    treasure_catalog_scroll_row_ = std::clamp(
        treasure_catalog_scroll_row_ + step, 0,
        kTreasureCatalogMaximumScrollRow);
    return true;
  }
  if (native_dialog_resource_ == kRosterOverviewDialog) {
    const auto maximum = std::max(
        0, roster_overview_row_count() - kRosterOverviewVisibleRows);
    roster_overview_scroll_row_ =
        std::clamp(roster_overview_scroll_row_ + step, 0, maximum);
    return true;
  }
  return false;
}

void StartupApplication::cancel_pointer() noexcept {
  native_item_detail_dragging_ = false;
  native_item_detail_drag_offset_x_ = 0;
  native_item_detail_drag_offset_y_ = 0;
  native_dialog_pressed_control_ = -1;
  native_dialog_close_pressed_ = false;
  small_map_dragging_ = false;
  small_map_close_pressed_ = false;
  small_map_pointer_active_ = false;
  unit_info_pressed_tab_ = -1;
  pressed_menu_ = -1;
  close_top_menu();
  top_menu_hovered_root_ = -1;
}

bool StartupApplication::key_down(std::int32_t virtual_key) noexcept {
  if (!focused_) return false;

  constexpr std::int32_t vk_escape = 0x1B;
  constexpr std::int32_t vk_left = 0x25;
  constexpr std::int32_t vk_up = 0x26;
  constexpr std::int32_t vk_right = 0x27;
  constexpr std::int32_t vk_down = 0x28;
  constexpr std::int32_t vk_end = 0x23;
  constexpr std::int32_t vk_home = 0x24;
  constexpr std::int32_t vk_enter = 0x0D;
  constexpr std::int32_t vk_space = 0x20;
  constexpr std::int32_t vk_f10 = 0x79;

  const auto first_selectable = [this](std::int32_t root) noexcept {
    const auto count = top_menu_item_count(root);
    for (std::int32_t index = 0; index < count; ++index) {
      if (top_menu_item_state(root, index) == 0) return index;
    }
    return -1;
  };
  const auto next_selectable = [this](std::int32_t root, std::int32_t current,
                                      std::int32_t direction) noexcept {
    const auto count = top_menu_item_count(root);
    if (count == 0) return -1;
    auto index = current;
    for (std::int32_t step = 0; step < count; ++step) {
      index = (index + direction + count) % count;
      if (top_menu_item_state(root, index) == 0) return index;
    }
    return -1;
  };

  if (story().battle_item_menu_target_active()) {
    if (virtual_key == vk_escape) {
      story().pointer_secondary();
      return true;
    }
    return virtual_key == vk_left || virtual_key == vk_up ||
           virtual_key == vk_right || virtual_key == vk_down;
  }
  if (story().battle_item_menu_visible()) {
    return story().battle_item_menu_key_down(virtual_key);
  }

  if (native_dialog_visible()) {
    if (native_dialog_resource_ == kEditorDialog) {
      if (virtual_key == vk_escape || virtual_key == vk_f10 ||
          virtual_key == vk_enter || virtual_key == vk_space) {
        queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
        close_native_dialog();
        return true;
      }
      if (virtual_key == vk_home || virtual_key == vk_end ||
          virtual_key == vk_up || virtual_key == vk_down) {
        auto row = editor_selected_row_;
        if (virtual_key == vk_home) row = 0;
        if (virtual_key == vk_end) row = kClassAttackRangeRowCount - 1;
        if (virtual_key == vk_up) row = std::max(0, row - 1);
        if (virtual_key == vk_down) {
          row = std::min(kClassAttackRangeRowCount - 1, row + 1);
        }
        if (row != editor_selected_row_) {
          select_editor_row(row);
          queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0,
                       false});
        }
        return true;
      }
      if (virtual_key == vk_left || virtual_key == vk_right) {
        adjust_editor_attack_range(virtual_key == vk_left ? -1 : 1);
        queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
        return true;
      }
      return false;
    }
    if (native_dialog_resource_ == kUnitInfoDialog) {
      if (unit_info_item_detail_open_) {
        if (virtual_key == vk_escape || virtual_key == vk_f10 ||
            virtual_key == vk_enter || virtual_key == vk_space) {
          close_unit_info_item_detail();
          return true;
        }
        return false;
      }
      if (virtual_key == vk_escape || virtual_key == vk_f10 ||
          virtual_key == vk_enter || virtual_key == vk_space) {
        queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
        close_native_top_dialog();
        return true;
      }
      if (virtual_key == vk_left || virtual_key == vk_right) {
        unit_info_page_ = (unit_info_page_ +
                           (virtual_key == vk_left ? 4 : 1)) % 5;
        queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
        return true;
      }
      return false;
    }
    if (native_dialog_resource_ == kTreasureCatalogDialog) {
      if (treasure_catalog_detail_index_ >= 0) {
        if (virtual_key == vk_escape || virtual_key == vk_f10) {
          treasure_catalog_detail_index_ = -1;
          native_item_detail_origin_x_ = -1;
          native_item_detail_origin_y_ = -1;
          native_item_detail_dragging_ = false;
          native_item_detail_drag_offset_x_ = 0;
          native_item_detail_drag_offset_y_ = 0;
          return true;
        }
        if (virtual_key == vk_enter || virtual_key == vk_space) {
          apply_native_dialog_control(kNativeDialogConfirmControl);
          return true;
        }
        return false;
      }
      if (virtual_key == vk_escape || virtual_key == vk_f10) {
        queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
        close_native_dialog();
        return true;
      }
      if (virtual_key == vk_enter || virtual_key == vk_space) {
        if (treasure_catalog_hovered_index_ >= 0) {
          treasure_catalog_detail_index_ = treasure_catalog_hovered_index_;
          place_native_item_detail_at_pointer();
        } else {
          apply_native_dialog_control(kNativeDialogConfirmControl);
        }
        return true;
      }
      if (virtual_key == vk_home || virtual_key == vk_end ||
          virtual_key == vk_left || virtual_key == vk_right ||
          virtual_key == vk_up || virtual_key == vk_down) {
        auto index = treasure_catalog_hovered_index_;
        if (index < 0) index = treasure_catalog_scroll_row_ * kTreasureCatalogColumns;
        if (virtual_key == vk_home) index = 0;
        if (virtual_key == vk_end) index = kTreasureCatalogEntryCount - 1;
        if (virtual_key == vk_left && index % kTreasureCatalogColumns != 0) --index;
        if (virtual_key == vk_right &&
            index % kTreasureCatalogColumns != kTreasureCatalogColumns - 1 &&
            index + 1 < kTreasureCatalogEntryCount) ++index;
        if (virtual_key == vk_up) index = std::max(0, index - kTreasureCatalogColumns);
        if (virtual_key == vk_down) {
          index = std::min(kTreasureCatalogEntryCount - 1,
                           index + kTreasureCatalogColumns);
        }
        treasure_catalog_hovered_index_ = index;
        const auto index_row = index / kTreasureCatalogColumns;
        if (index_row < treasure_catalog_scroll_row_) {
          treasure_catalog_scroll_row_ = index_row;
        } else if (index_row >= treasure_catalog_scroll_row_ +
                                     kTreasureCatalogVisibleRows) {
          treasure_catalog_scroll_row_ =
              index_row - kTreasureCatalogVisibleRows + 1;
        }
        treasure_catalog_scroll_row_ = std::clamp(
            treasure_catalog_scroll_row_, 0, kTreasureCatalogMaximumScrollRow);
        return true;
      }
      return false;
    }
    if (native_dialog_resource_ == kTerrainOverviewDialog) {
      if (virtual_key == vk_escape || virtual_key == vk_enter ||
          virtual_key == vk_space || virtual_key == vk_f10) {
        queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
        close_native_dialog();
        return true;
      }
      if (virtual_key == vk_home || virtual_key == vk_end ||
          virtual_key == vk_up || virtual_key == vk_down) {
        auto row = terrain_overview_selected_row_;
        if (virtual_key == vk_home) row = 0;
        if (virtual_key == vk_end) row = kTerrainOverviewRows - 1;
        if (virtual_key == vk_up) row = row <= 0 ? 0 : row - 1;
        if (virtual_key == vk_down) {
          row = row < 0 ? 0 : std::min(kTerrainOverviewRows - 1, row + 1);
        }
        if (row >= 0 && row != terrain_overview_selected_row_) {
          terrain_overview_selected_row_ = row;
          keep_terrain_overview_selection_visible();
          queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
        }
        return true;
      }
      return false;
    }
    if (native_dialog_resource_ == kItemOverviewDialog) {
      if (item_overview_item_detail_open_) {
        if (virtual_key == vk_escape || virtual_key == vk_f10 ||
            virtual_key == vk_enter || virtual_key == vk_space) {
          close_item_overview_item_detail();
          return true;
        }
        return false;
      }
      if (virtual_key == vk_escape || virtual_key == vk_enter ||
          virtual_key == vk_space || virtual_key == vk_f10) {
        queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
        close_native_dialog();
        return true;
      }
      if (virtual_key == vk_left || virtual_key == vk_right) {
        const auto next_tab = virtual_key == vk_left ? 0 : 1;
        if (next_tab != item_overview_tab_) {
          item_overview_tab_ = next_tab;
          item_overview_hovered_row_ = -1;
          queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
        }
        return true;
      }
      const auto row_count = item_overview_row_count();
      if (virtual_key == vk_home || virtual_key == vk_end ||
          virtual_key == vk_up || virtual_key == vk_down) {
        auto row = item_overview_selected_row();
        if (virtual_key == vk_home) row = 0;
        if (virtual_key == vk_end) row = row_count - 1;
        if (virtual_key == vk_up) row = row <= 0 ? 0 : row - 1;
        if (virtual_key == vk_down) {
          row = row < 0 ? 0 : std::min(row_count - 1, row + 1);
        }
        if (row >= 0 && row != item_overview_selected_row()) {
          item_overview_selected_rows_[item_overview_tab_] = row;
          keep_item_overview_selection_visible();
          queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
        }
        return true;
      }
      return false;
    }
    if (virtual_key == vk_escape) {
      if (native_dialog_resource_ == kSaveConfirmDialog) {
        native_dialog_resource_ =
            pending_save_action_ == 101 ? kSaveDialog : kLoadDialog;
        native_dialog_hovered_control_ = -1;
        return true;
      }
      if (native_dialog_resource_ == kLoadDialog ||
          native_dialog_resource_ == kSaveDialog ||
          native_dialog_resource_ == kSaveNoticeDialog) {
        pending_save_action_ = 0;
        pending_save_slot_ = -1;
        close_native_dialog();
        return true;
      }
      if (native_dialog_resource_ == kEnvironmentDialog &&
          environment_combo_open_) {
        environment_combo_open_ = false;
        environment_combo_hovered_option_ = -1;
        return true;
      }
      close_native_dialog();
      return true;
    }
    if ((native_dialog_resource_ == kLoadDialog ||
         native_dialog_resource_ == kSaveDialog) &&
        (virtual_key == vk_up || virtual_key == vk_down)) {
      const auto direction = virtual_key == vk_up ? -1 : 1;
      save_dialog_selected_row_ =
          (save_dialog_selected_row_ + direction + kSaveRowCount) %
          kSaveRowCount;
      save_dialog_hovered_row_ = save_dialog_selected_row_;
      return true;
    }
    if (virtual_key == vk_enter || virtual_key == vk_space) {
      if (native_dialog_resource_ == kLoadDialog ||
          native_dialog_resource_ == kSaveDialog) {
        save_dialog_hovered_row_ = save_dialog_selected_row_;
        pending_save_action_ =
            native_dialog_resource_ == kSaveDialog ? 101 : 102;
        pending_save_slot_ = save_dialog_selected_row_;
        native_dialog_resource_ = kSaveConfirmDialog;
        native_dialog_hovered_control_ = -1;
        native_dialog_pressed_control_ = -1;
        native_dialog_close_hovered_ = false;
        native_dialog_close_pressed_ = false;
      } else if (native_dialog_resource_ == kSaveConfirmDialog) {
        apply_native_dialog_control(kSaveConfirmYesControl);
      } else if (native_dialog_resource_ == kSaveNoticeDialog) {
        apply_native_dialog_control(kSaveNoticeOkControl);
      } else if (native_dialog_resource_ == kEnvironmentDialog) {
        apply_native_dialog_control(kEnvironmentConfirmControl);
      } else {
        queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
        queued_command_ = kNativeDialogConfirmControl;
        close_native_dialog();
      }
      return true;
    }
    return virtual_key == vk_f10 || virtual_key == vk_left ||
           virtual_key == vk_up || virtual_key == vk_right ||
           virtual_key == vk_down;
  }

  if (top_menu_open_root_ >= 0) {
    if (virtual_key == vk_escape || virtual_key == vk_f10) {
      close_top_menu();
      top_menu_hovered_root_ = -1;
      return true;
    }
    if (virtual_key == vk_left || virtual_key == vk_right) {
      const auto direction = virtual_key == vk_left ? -1 : 1;
      top_menu_open_root_ = (top_menu_open_root_ + direction +
                             kTopMenuCount) % kTopMenuCount;
      top_menu_hovered_root_ = top_menu_open_root_;
      top_menu_hovered_item_ = first_selectable(top_menu_open_root_);
      top_menu_pressed_item_ = -1;
      return true;
    }
    if (virtual_key == vk_up || virtual_key == vk_down) {
      const auto direction = virtual_key == vk_up ? -1 : 1;
      top_menu_hovered_item_ = next_selectable(
          top_menu_open_root_, top_menu_hovered_item_, direction);
      top_menu_pressed_item_ = -1;
      return true;
    }
    if (virtual_key == vk_enter || virtual_key == vk_space) {
      activate_top_menu_item(top_menu_open_root_, top_menu_hovered_item_);
      return true;
    }
    return false;
  }

  if (virtual_key == vk_f10) {
    if (!top_menu_enabled_) return false;
    top_menu_open_root_ = 0;
    top_menu_hovered_root_ = 0;
    top_menu_hovered_item_ = first_selectable(0);
    top_menu_pressed_item_ = -1;
    return true;
  }
  return false;
}

std::int32_t StartupApplication::take_command() noexcept {
  const std::int32_t command = queued_command_;
  queued_command_ = 0;
  return command;
}

void StartupApplication::queue_story_audio_event(
    const StoryAudioEvent& event) noexcept {
  if (audio_count_ >= std::size(audio_queue_)) return;
  const auto index = static_cast<std::size_t>(
      (audio_head_ + audio_count_) % std::size(audio_queue_));
  auto& storage = audio_asset_storage_[index];
  storage.clear();
  AudioCommand command;
  switch (event.type) {
    case StoryAudioEventType::play_sound: {
      char path[80];
      if (event.id >= 0 && event.id <= 42) {
        std::snprintf(path, sizeof(path), "assets/audio/native/se%02d.wav",
                      event.id);
      } else if (event.id >= 100 && event.id <= 136) {
        std::snprintf(path, sizeof(path),
                      "assets/audio/native/se_m_%02d.wav", event.id - 100);
      } else if (event.id >= 200 && event.id <= 208) {
        std::snprintf(path, sizeof(path),
                      "assets/audio/native/se_e_%02d.wav", event.id - 200);
      } else {
        return;
      }
      storage = path;
      command.type = AudioCommand::Type::play_sound;
      command.id = event.id;
      command.loop = event.loop;
      break;
    }
    case StoryAudioEventType::stop_sound:
      command.type = AudioCommand::Type::stop_sound;
      command.id = -1;
      break;
    case StoryAudioEventType::play_music: {
      char path[80];
      std::snprintf(path, sizeof(path),
                    "assets/audio/bgm/%02d-AudioTrack %02d.mp3", event.id,
                    event.id);
      storage = path;
      command.type = AudioCommand::Type::play_music;
      command.id = event.id;
      command.loop = event.loop;
      break;
    }
    case StoryAudioEventType::stop_music:
      command.type = AudioCommand::Type::stop_music;
      command.id = -1;
      break;
    case StoryAudioEventType::none:
      return;
  }
  command.asset = storage.empty() ? nullptr : storage.c_str();
  queue_audio(command);
}

void StartupApplication::queue_audio(AudioCommand command) noexcept {
  if (audio_count_ >= sizeof(audio_queue_) / sizeof(audio_queue_[0])) {
    return;
  }
  const std::uint8_t index = static_cast<std::uint8_t>((audio_head_ + audio_count_) % 8);
  audio_queue_[index] = command;
  ++audio_count_;
}

bool StartupApplication::take_audio(AudioCommand& command) noexcept {
  StoryAudioEvent story_audio;
  while (story_.take_audio_event(story_audio)) {
    queue_story_audio_event(story_audio);
  }
  if (audio_count_ == 0) {
    command = {};
    return false;
  }
  command = audio_queue_[audio_head_];
  audio_head_ = static_cast<std::uint8_t>((audio_head_ + 1) % 8);
  --audio_count_;
  return true;
}

std::int32_t StartupApplication::window_width() const noexcept {
  const auto main_width = client_width() + kBorderWidth * 2;
  if (!small_map_visible()) return main_width;
  const auto map = small_map_window_rect();
  return std::max(main_width, map.x + map.width);
}

std::int32_t StartupApplication::window_height() const noexcept {
  const auto main_height =
      client_height() + kBorderWidth * 2 + kTitleHeight + kMenuBarHeight;
  if (!small_map_visible()) return main_height;
  const auto map = small_map_window_rect();
  return std::max(main_height, map.y + map.height);
}

std::int32_t StartupApplication::client_origin_x() const noexcept { return kBorderWidth; }

std::int32_t StartupApplication::client_origin_y() const noexcept {
  return kBorderWidth + kTitleHeight + kMenuBarHeight;
}

std::int32_t StartupApplication::client_width() const noexcept {
  return client_width_;
}

std::int32_t StartupApplication::client_height() const noexcept {
  constexpr std::int32_t kPartySetupWindowHeight = 494;
  const auto party_height = story_.party_selection_pending()
                                ? std::max(kStartupClientHeight,
                                           kPartySetupWindowHeight)
                                : kStartupClientHeight;
  return std::max(party_height, client_height_);
}

void StartupApplication::sync_client_surface() noexcept {
  const bool battle_surface =
      stage_ == Stage::opening_scene && story_.scene_mode() == 3 &&
      story_.battle_width() > 0 && story_.battle_height() > 0;
  const bool should_maximize =
      battle_surface && environment_settings_.auto_maximize &&
      host_viewport_width_ > 0 && host_viewport_height_ > 0;

  auto next_width = kStartupClientWidth;
  auto next_height = kStartupClientHeight;
  if (should_maximize) {
    // 0x47BC6B calls ShowWindow(SW_MAXIMIZE); WM_MOVE derives the client from
    // the window rectangle. The Web host uses the same arithmetic: remove the
    // reconstructed border, title and menu bar from its available viewport.
    next_width = std::max(
        kStartupClientWidth,
        host_viewport_width_ - kBorderWidth * 2);
    next_height = std::max(
        kStartupClientHeight,
        host_viewport_height_ - kBorderWidth * 2 - kTitleHeight -
            kMenuBarHeight);
  }
  auto_maximized_ = should_maximize;
  if (next_width == client_width_ && next_height == client_height_) return;
  // 0x47BDE5 pushes the new client rectangle into 0x4B4250. The shared story
  // surface consumes the same dimensions for camera, hover and menu geometry.
  client_width_ = next_width;
  client_height_ = next_height;
  story_.set_client_size(client_width_, client_height_);
}

bool StartupApplication::small_map_visible() const noexcept {
  return small_map_open_ && story_.scene_mode() == 3 &&
         story_.battle_width() > 0 && story_.battle_height() > 0;
}

Rect StartupApplication::small_map_window_rect() const noexcept {
  if (!small_map_visible()) return {};
  const auto map_width = story_.battle_width() * kSmallMapPixelsPerCell;
  const auto map_height = story_.battle_height() * kSmallMapPixelsPerCell;
  return {client_origin_x() + client_width(), client_origin_y(),
          map_width + kSmallMapOuterExtraWidth,
          map_height + kSmallMapOuterExtraHeight};
}

Rect StartupApplication::small_map_client_rect() const noexcept {
  const auto window = small_map_window_rect();
  if (window.width == 0 || window.height == 0) return {};
  return {window.x + kSmallMapClientX, window.y + kSmallMapClientY,
          window.width - kSmallMapOuterExtraWidth,
          window.height - kSmallMapOuterExtraHeight};
}

Rect StartupApplication::small_map_viewport_rect() const noexcept {
  const auto client = small_map_client_rect();
  if (client.width == 0 || client.height == 0) return {};
  const auto viewport_width =
      std::min(client.width, kStartupClientWidth / kSmallMapCameraScale);
  const auto viewport_height =
      std::min(client.height, 400 / kSmallMapCameraScale);
  const auto local_x = std::clamp(
      story_.battle_camera_x() / kSmallMapCameraScale, 0,
      std::max(0, client.width - viewport_width));
  const auto local_y = std::clamp(
      story_.battle_camera_y() / kSmallMapCameraScale, 0,
      std::max(0, client.height - viewport_height));
  return {client.x + local_x, client.y + local_y,
          viewport_width, viewport_height};
}

Rect StartupApplication::small_map_close_rect() const noexcept {
  const auto window = small_map_window_rect();
  if (window.width == 0 || window.height == 0) return {};
  return {window.x + window.width - 20, window.y + 5, 15, 14};
}

void StartupApplication::close_small_map() noexcept {
  small_map_open_ = false;
  small_map_dragging_ = false;
  small_map_close_hovered_ = false;
  small_map_close_pressed_ = false;
  small_map_pointer_active_ = false;
  small_map_pointer_window_x_ = -1;
  small_map_pointer_window_y_ = -1;
}

void StartupApplication::set_small_map_pointer(
    std::int32_t window_x, std::int32_t window_y) noexcept {
  if (!small_map_visible()) {
    close_small_map();
    return;
  }
  small_map_pointer_window_x_ = window_x;
  small_map_pointer_window_y_ = window_y;
  small_map_pointer_active_ =
      contains(small_map_window_rect(), window_x, window_y);
  if (!small_map_pointer_active_) {
    small_map_close_hovered_ = false;
    small_map_close_pressed_ = false;
    if (!small_map_dragging_) return;
  }

  if (small_map_dragging_) {
    // 0x460EC2 snaps drag deltas to the six-pixel SmallMap cell grid before
    // writing the viewport back through 0x461157.
    const auto delta_x =
        ((window_x - small_map_drag_pointer_x_) /
         kSmallMapPixelsPerCell) *
        kSmallMapPixelsPerCell;
    const auto delta_y =
        ((window_y - small_map_drag_pointer_y_) /
         kSmallMapPixelsPerCell) *
        kSmallMapPixelsPerCell;
    const auto client = small_map_client_rect();
    const auto viewport_width = std::min(
        client.width, kStartupClientWidth / kSmallMapCameraScale);
    const auto viewport_height = std::min(client.height, 400 / kSmallMapCameraScale);
    const auto maximum_x = std::max(0, client.width - viewport_width);
    const auto maximum_y = std::max(0, client.height - viewport_height);
    const auto local_x =
        std::clamp(small_map_drag_viewport_x_ + delta_x, 0, maximum_x);
    const auto local_y =
        std::clamp(small_map_drag_viewport_y_ + delta_y, 0, maximum_y);
    story_.set_battle_camera(local_x * kSmallMapCameraScale,
                             local_y * kSmallMapCameraScale);
    return;
  }

  small_map_close_hovered_ =
      contains(small_map_close_rect(), window_x, window_y);
  if (small_map_close_pressed_ && !small_map_close_hovered_) {
    small_map_close_pressed_ = false;
  }
}

Rect StartupApplication::application_menu_rect() const noexcept { return kApplicationMenuWindow; }

Rect StartupApplication::application_menu_button(std::int32_t index) const noexcept {
  return index >= 0 && index < kApplicationMenuCount ? kApplicationMenuButtons[index] : Rect{};
}

std::int32_t StartupApplication::application_menu_command(std::int32_t index) const noexcept {
  return index >= 0 && index < kApplicationMenuCount ? kApplicationMenuCommands[index] : 0;
}

const char* StartupApplication::application_menu_label(std::int32_t index) const noexcept {
  return index >= 0 && index < kApplicationMenuCount ? kApplicationMenuLabels[index] : "";
}

const char* StartupApplication::top_menu_label(std::int32_t index) const noexcept {
  return index >= 0 && index < kTopMenuCount ? kTopMenuLabels[index] : "";
}

std::int32_t StartupApplication::top_menu_label_size(
    std::int32_t index) const noexcept {
  return index >= 0 && index < kTopMenuCount ? kTopMenuLabelSizes[index] : 0;
}

std::int32_t StartupApplication::top_menu_root_state(
    std::int32_t index) const noexcept {
  if (index < 0 || index >= kTopMenuCount) return 1;
  return index < 3 && !top_menu_enabled_ ? 1 : 0;
}

Rect StartupApplication::top_menu_root_rect(std::int32_t index) const noexcept {
  return index >= 0 && index < kTopMenuCount ? kTopMenuRootRects[index] : Rect{};
}

Rect StartupApplication::top_menu_popup_rect(std::int32_t root) const noexcept {
  if (root < 0 || root >= kTopMenuCount) return {};
  return {kTopMenuRootRects[root].x, 0, top_menu_popup_width(root),
          top_menu_popup_height(root)};
}

std::int32_t StartupApplication::top_menu_item_count(
    std::int32_t root) const noexcept {
  std::int32_t count = 0;
  top_menu_items(root, &count);
  return count;
}

Rect StartupApplication::top_menu_item_rect(std::int32_t root,
                                            std::int32_t index) const noexcept {
  std::int32_t count = 0;
  const auto* items = top_menu_items(root, &count);
  if (items == nullptr || index < 0 || index >= count) return {};
  std::int32_t y = 0;
  for (std::int32_t current = 0; current < index; ++current) {
    y += items[current].height;
  }
  return {kTopMenuRootRects[root].x, y, top_menu_popup_width(root),
          items[index].height};
}

std::int32_t StartupApplication::top_menu_item_command(
    std::int32_t root, std::int32_t index) const noexcept {
  std::int32_t count = 0;
  const auto* items = top_menu_items(root, &count);
  if (items == nullptr || index < 0 || index >= count) return 0;
  return items[index].command;
}

std::int32_t StartupApplication::top_menu_item_state(
    std::int32_t root, std::int32_t index) const noexcept {
  std::int32_t count = 0;
  const auto* items = top_menu_items(root, &count);
  if (items == nullptr || index < 0 || index >= count) return 3;
  if (items[index].state == 3) return 3;
  // AutoDLL extension menus are application-wide and remain available on the
  // startup menu. The native File/Function/Intelligence roots stay disabled
  // until the game has created their controller.
  if (!top_menu_enabled_ && root < 3) return 1;
  const auto command = items[index].command;
  const bool runtime_mode_is_three = story_.scene_mode() == 3;
  // These four rows are captured disabled in APPMENU itself; the native
  // battle controller enables them from the live scene state.
  if (root == 1 && command == 109) {
    return story_.can_end_player_turn() ? 0 : 1;
  }
  if (root == 1 && command == 110) {
    return story_.has_unacted_friendly() ? 0 : 1;
  }
  if (root == 2 && command == 106 && !runtime_mode_is_three) {
    return 1;
  }
  if (root == 2 && command == 106) return 0;
  if (root == 2 && command == kSmallMapCommand) {
    return runtime_mode_is_three ? 0 : 1;
  }
  if (items[index].state != 0) return 1;
  return items[index].state;
}

const char* StartupApplication::top_menu_item_label(
    std::int32_t root, std::int32_t index) const noexcept {
  std::int32_t count = 0;
  const auto* items = top_menu_items(root, &count);
  if (items == nullptr || index < 0 || index >= count) return "";
  return items[index].label;
}

std::int32_t StartupApplication::top_menu_item_label_size(
    std::int32_t root, std::int32_t index) const noexcept {
  std::int32_t count = 0;
  const auto* items = top_menu_items(root, &count);
  if (items == nullptr || index < 0 || index >= count) return 0;
  return items[index].label_size;
}

bool StartupApplication::top_menu_item_checked(
    std::int32_t root, std::int32_t index) const noexcept {
  std::int32_t count = 0;
  const auto* items = top_menu_items(root, &count);
  if (items == nullptr || index < 0 || index >= count) return false;
  const auto speed = speed_menu_rate(items[index].command);
  return speed != 0 && speed == playback_rate_;
}

void StartupApplication::set_playback_rate(std::int32_t rate) noexcept {
  if (rate == 1 || rate == 2 || rate == 3 || rate == 5) {
    playback_rate_ = rate;
  }
}

void StartupApplication::set_native_dialog_message_width(
    std::int32_t width) noexcept {
  if (native_dialog_resource_ != kSaveConfirmDialog) {
    native_dialog_message_extra_width_ = 0;
    return;
  }
  // 0x46F335 measures the longest newline-delimited line and grows the
  // resource-340 message control from its original 164-pixel width.
  native_dialog_message_extra_width_ =
      std::clamp(width - 164, 0, 1024);
}

Rect StartupApplication::native_dialog_rect() const noexcept {
  if (native_dialog_resource_ == kEditorDialog) {
    return {(client_width() - kEditorWindowWidth) / 2,
            (client_height() - kEditorWindowHeight) / 2,
            kEditorWindowWidth, kEditorWindowHeight};
  }
  if (native_dialog_resource_ == kUnitInfoDialog) {
    return {(client_width() - kUnitInfoWindowWidth) / 2,
            (client_height() - kUnitInfoWindowHeight) / 2,
            kUnitInfoWindowWidth, kUnitInfoWindowHeight};
  }
  if (native_dialog_resource_ == kRosterOverviewDialog) {
    return {(client_width() - kRosterOverviewWindowWidth) / 2,
            (client_height() - kRosterOverviewWindowHeight) / 2,
            kRosterOverviewWindowWidth, kRosterOverviewWindowHeight};
  }
  if (native_dialog_resource_ == kTreasureCatalogDialog) {
    return {(client_width() - kTreasureCatalogWindowWidth) / 2,
            (client_height() - kTreasureCatalogWindowHeight) / 2,
            kTreasureCatalogWindowWidth, kTreasureCatalogWindowHeight};
  }
  if (native_dialog_resource_ == kTerrainOverviewDialog) {
    return {(client_width() - kTerrainOverviewWindowWidth) / 2,
            (client_height() - kTerrainOverviewWindowHeight) / 2,
            kTerrainOverviewWindowWidth, kTerrainOverviewWindowHeight};
  }
  if (native_dialog_resource_ == kItemOverviewDialog) {
    return {(client_width() - kItemOverviewWindowWidth) / 2,
            (client_height() - kItemOverviewWindowHeight) / 2,
            kItemOverviewWindowWidth, kItemOverviewWindowHeight};
  }
  if (native_dialog_resource_ == kLoadDialog ||
      native_dialog_resource_ == kSaveDialog) {
    return {(client_width() - kSaveWindowWidth) / 2,
            (client_height() - kSaveWindowHeight) / 2,
            kSaveWindowWidth, kSaveWindowHeight};
  }
  if (native_dialog_resource_ == kSaveConfirmDialog) {
    const auto width = kSaveConfirmWindowWidth +
                       native_dialog_message_extra_width_;
    return {(client_width() - width) / 2,
            (client_height() - kSaveConfirmWindowHeight) / 2,
            width, kSaveConfirmWindowHeight};
  }
  if (native_dialog_resource_ == kSaveNoticeDialog) {
    return {(client_width() - kSaveNoticeWindowWidth) / 2,
            (client_height() - kSaveNoticeWindowHeight) / 2,
            kSaveNoticeWindowWidth, kSaveNoticeWindowHeight};
  }
  if (native_dialog_resource_ == kVersionInfoDialog) {
    return {(client_width() - kVersionInfoWindowWidth) / 2,
            (client_height() - kVersionInfoWindowHeight) / 2,
            kVersionInfoWindowWidth, kVersionInfoWindowHeight};
  }
  if (native_dialog_resource_ == kEnvironmentDialog) {
    return {(client_width() - kEnvironmentWindowWidth) / 2,
            (client_height() - kEnvironmentWindowHeight) / 2,
            kEnvironmentWindowWidth, kEnvironmentWindowHeight};
  }
  return {};
}

Rect StartupApplication::native_dialog_client_rect() const noexcept {
  const auto dialog = native_dialog_rect();
  const auto client =
      native_dialog_resource_ == kEditorDialog
          ? kEditorClientRect
          : native_dialog_resource_ == kUnitInfoDialog
          ? kUnitInfoClientRect
          : native_dialog_resource_ == kRosterOverviewDialog
          ? kRosterOverviewClientRect
          : native_dialog_resource_ == kTreasureCatalogDialog
          ? kTreasureCatalogClientRect
          : native_dialog_resource_ == kTerrainOverviewDialog
          ? kTerrainOverviewClientRect
          : native_dialog_resource_ == kItemOverviewDialog
          ? kItemOverviewClientRect
          : native_dialog_resource_ == kEnvironmentDialog
          ? kEnvironmentClientRect
          : native_dialog_resource_ == kLoadDialog ||
                    native_dialog_resource_ == kSaveDialog
                ? kSaveClientRect
                : native_dialog_resource_ == kSaveConfirmDialog
                      ? kSaveConfirmClientRect
                      : native_dialog_resource_ == kSaveNoticeDialog
                            ? kSaveNoticeClientRect
                            : kVersionInfoClientRect;
  const auto width = client.width +
      (native_dialog_resource_ == kSaveConfirmDialog
           ? native_dialog_message_extra_width_ : 0);
  return {dialog.x + client.x, dialog.y + client.y, width, client.height};
}

Rect StartupApplication::native_dialog_confirm_rect() const noexcept {
  if (unit_info_item_detail_open_) {
    const auto dialog_x =
        native_item_detail_origin_x_ >= 0
            ? native_item_detail_origin_x_
            : (client_width() - kUnitInfoItemDetailWindowWidth) / 2;
    const auto dialog_y =
        native_item_detail_origin_y_ >= 0
            ? native_item_detail_origin_y_
            : (client_height() - kUnitInfoItemDetailWindowHeight) / 2;
    return {dialog_x + kUnitInfoItemDetailConfirmRect.x,
            dialog_y + kUnitInfoItemDetailConfirmRect.y,
            kUnitInfoItemDetailConfirmRect.width,
            kUnitInfoItemDetailConfirmRect.height};
  }
  if (item_overview_item_detail_open_) {
    const auto dialog_x =
        native_item_detail_origin_x_ >= 0
            ? native_item_detail_origin_x_
            : (client_width() - kTreasureDetailWindowWidth) / 2;
    const auto dialog_y =
        native_item_detail_origin_y_ >= 0
            ? native_item_detail_origin_y_
            : (client_height() - kTreasureDetailWindowHeight) / 2;
    return {dialog_x + kTreasureDetailClientRect.x +
                kTreasureDetailConfirmRect.x,
            dialog_y + kTreasureDetailClientRect.y +
                kTreasureDetailConfirmRect.y,
            kTreasureDetailConfirmRect.width,
            kTreasureDetailConfirmRect.height};
  }
  if (native_dialog_resource_ == kEditorDialog) {
    const auto client = native_dialog_client_rect();
    return {client.x + kEditorConfirmRect.x,
            client.y + kEditorConfirmRect.y,
            kEditorConfirmRect.width, kEditorConfirmRect.height};
  }
  if (native_dialog_resource_ == kUnitInfoDialog) {
    const auto client = native_dialog_client_rect();
    return {client.x + kUnitInfoConfirmRect.x,
            client.y + kUnitInfoConfirmRect.y,
            kUnitInfoConfirmRect.width, kUnitInfoConfirmRect.height};
  }
  if (native_dialog_resource_ == kRosterOverviewDialog) {
    const auto client = native_dialog_client_rect();
    return {client.x + kRosterOverviewConfirmRect.x,
            client.y + kRosterOverviewConfirmRect.y,
            kRosterOverviewConfirmRect.width,
            kRosterOverviewConfirmRect.height};
  }
  if (native_dialog_resource_ == kTreasureCatalogDialog) {
    if (treasure_catalog_detail_index_ >= 0) {
      const auto origin_x =
          native_item_detail_origin_x_ >= 0
              ? native_item_detail_origin_x_
              : (client_width() - kTreasureDetailWindowWidth) / 2;
      const auto origin_y =
          native_item_detail_origin_y_ >= 0
              ? native_item_detail_origin_y_
              : (client_height() - kTreasureDetailWindowHeight) / 2;
      return {origin_x + kTreasureDetailClientRect.x +
                  kTreasureDetailConfirmRect.x,
              origin_y + kTreasureDetailClientRect.y +
                  kTreasureDetailConfirmRect.y,
              kTreasureDetailConfirmRect.width,
              kTreasureDetailConfirmRect.height};
    }
    const auto client = native_dialog_client_rect();
    return {client.x + kTreasureCatalogConfirmRect.x,
            client.y + kTreasureCatalogConfirmRect.y,
            kTreasureCatalogConfirmRect.width,
            kTreasureCatalogConfirmRect.height};
  }
  if (native_dialog_resource_ == kSaveConfirmDialog) {
    return native_dialog_control_rect(kSaveConfirmYesControl);
  }
  const auto dialog = native_dialog_rect();
  const auto client = native_dialog_client_rect();
  const auto control =
      native_dialog_resource_ == kTerrainOverviewDialog
          ? kTerrainOverviewConfirmRect
          : native_dialog_resource_ == kItemOverviewDialog
          ? kItemOverviewConfirmRect
          : native_dialog_resource_ == kEnvironmentDialog
          ? kEnvironmentConfirmRect
          : native_dialog_resource_ == kSaveNoticeDialog
                      ? kSaveNoticeOkRect
                      : native_dialog_resource_ == kLoadDialog ||
                                native_dialog_resource_ == kSaveDialog
                            ? kSaveCancelRect
                            : kVersionInfoConfirmRect;
  return {client.x + control.x, client.y + control.y, control.width,
          control.height};
}

Rect StartupApplication::native_dialog_cancel_rect() const noexcept {
  if (native_dialog_resource_ == kItemOverviewDialog ||
      native_dialog_resource_ == kTerrainOverviewDialog ||
      native_dialog_resource_ == kTreasureCatalogDialog ||
      native_dialog_resource_ == kRosterOverviewDialog ||
      native_dialog_resource_ == kUnitInfoDialog ||
      native_dialog_resource_ == kEditorDialog) {
    return native_dialog_confirm_rect();
  }
  if (native_dialog_resource_ != kEnvironmentDialog &&
      native_dialog_resource_ != kLoadDialog &&
      native_dialog_resource_ != kSaveDialog) return {};
  const auto client = native_dialog_client_rect();
  const auto rect = native_dialog_resource_ == kEnvironmentDialog
                        ? kEnvironmentCancelRect
                        : kSaveCancelRect;
  return {client.x + rect.x, client.y + rect.y, rect.width, rect.height};
}

Rect StartupApplication::native_dialog_control_rect(
    std::int32_t control_id) const noexcept {
  if (unit_info_item_detail_open_) {
    return control_id == kNativeDialogConfirmControl
               ? native_dialog_confirm_rect() : Rect{};
  }
  if (native_dialog_resource_ == kEditorDialog) {
    const auto client = native_dialog_client_rect();
    const auto* control = control_id == kEditorListControl
                              ? &kEditorListRect
                              : control_id == kEditorDecreaseControl
                                    ? &kEditorDecreaseRect
                                    : control_id == kEditorIncreaseControl
                                          ? &kEditorIncreaseRect
                                          : control_id == kEditorResetControl
                                                ? &kEditorResetRect
                                                : control_id ==
                                                          kNativeDialogConfirmControl
                                                      ? &kEditorConfirmRect
                                                      : nullptr;
    return control == nullptr
               ? Rect{}
               : Rect{client.x + control->x, client.y + control->y,
                      control->width, control->height};
  }
  if (native_dialog_resource_ == kUnitInfoDialog) {
    const auto client = native_dialog_client_rect();
    const auto* control = control_id == kUnitInfoPreviousControl
                              ? &kUnitInfoPreviousRect
                              : control_id == kUnitInfoNextControl
                                    ? &kUnitInfoNextRect
                                    : control_id == kNativeDialogConfirmControl
                                          ? &kUnitInfoConfirmRect
                                          : control_id == kUnitInfoTabControl
                                                ? &kUnitInfoTabRect
                                                : nullptr;
    return control == nullptr
               ? Rect{}
               : Rect{client.x + control->x, client.y + control->y,
                      control->width, control->height};
  }
  if (native_dialog_resource_ == kRosterOverviewDialog) {
    const auto client = native_dialog_client_rect();
    if (control_id == kRosterOverviewListControl) {
      return {client.x + kRosterOverviewListRect.x,
              client.y + kRosterOverviewListRect.y,
              kRosterOverviewListRect.width,
              kRosterOverviewListRect.height};
    }
    if (control_id == kRosterOverviewFriendlyControl) {
      return {client.x + kRosterOverviewFriendlyRect.x,
              client.y + kRosterOverviewFriendlyRect.y,
              kRosterOverviewFriendlyRect.width,
              kRosterOverviewFriendlyRect.height};
    }
    if (control_id == kRosterOverviewEnemyControl) {
      return {client.x + kRosterOverviewEnemyRect.x,
              client.y + kRosterOverviewEnemyRect.y,
              kRosterOverviewEnemyRect.width,
              kRosterOverviewEnemyRect.height};
    }
    return control_id == kNativeDialogConfirmControl
               ? native_dialog_confirm_rect() : Rect{};
  }
  if (native_dialog_resource_ == kTreasureCatalogDialog) {
    if (control_id == kNativeDialogConfirmControl) {
      return native_dialog_confirm_rect();
    }
    if (control_id == kTreasureCatalogCardControl) {
      const auto client = native_dialog_client_rect();
      return {client.x, client.y,
              kTreasureCatalogColumns * kTreasureCatalogCardWidth,
              kTreasureCatalogVisibleRows * kTreasureCatalogCardHeight};
    }
    return {};
  }
  if (native_dialog_resource_ == kTerrainOverviewDialog) {
    const auto client = native_dialog_client_rect();
    if (control_id == kTerrainOverviewListControl) {
      return {client.x + kTerrainOverviewListRect.x,
              client.y + kTerrainOverviewListRect.y,
              kTerrainOverviewListRect.width,
              kTerrainOverviewListRect.height};
    }
    if (control_id == kNativeDialogConfirmControl) {
      return {client.x + kTerrainOverviewConfirmRect.x,
              client.y + kTerrainOverviewConfirmRect.y,
              kTerrainOverviewConfirmRect.width,
              kTerrainOverviewConfirmRect.height};
    }
    return {};
  }
  if (native_dialog_resource_ == kItemOverviewDialog) {
    const auto client = native_dialog_client_rect();
    if (control_id == kItemOverviewTabControl) {
      return {client.x + kItemOverviewTabRect.x,
              client.y + kItemOverviewTabRect.y,
              kItemOverviewTabRect.width, kItemOverviewTabRect.height};
    }
    if (control_id == kItemOverviewWeaponListControl) {
      return {client.x + kItemOverviewWeaponListRect.x,
              client.y + kItemOverviewWeaponListRect.y,
              kItemOverviewWeaponListRect.width,
              kItemOverviewWeaponListRect.height};
    }
    if (control_id == kItemOverviewItemListControl) {
      return {client.x + kItemOverviewItemListRect.x,
              client.y + kItemOverviewItemListRect.y,
              kItemOverviewItemListRect.width,
              kItemOverviewItemListRect.height};
    }
    if (control_id == kNativeDialogConfirmControl) {
      return {client.x + kItemOverviewConfirmRect.x,
              client.y + kItemOverviewConfirmRect.y,
              kItemOverviewConfirmRect.width,
              kItemOverviewConfirmRect.height};
    }
    return {};
  }
  if (native_dialog_resource_ == kVersionInfoDialog) {
    return control_id == kNativeDialogConfirmControl
               ? native_dialog_confirm_rect()
               : Rect{};
  }
  if (native_dialog_resource_ == kSaveConfirmDialog) {
    const auto client = native_dialog_client_rect();
    if (control_id != kSaveConfirmYesControl &&
        control_id != kSaveConfirmNoControl) return {};
    const auto remaining = client.width - 150;
    const auto yes_x = remaining / 3;
    const auto no_x = 75 + remaining * 2 / 3;
    const auto rect = control_id == kSaveConfirmYesControl
                          ? Rect{yes_x, kSaveConfirmYesRect.y, 75, 21}
                          : Rect{no_x, kSaveConfirmNoRect.y, 75, 21};
    return {client.x + rect.x, client.y + rect.y, rect.width, rect.height};
  }
  if (native_dialog_resource_ == kSaveNoticeDialog) {
    const auto client = native_dialog_client_rect();
    return control_id == kSaveNoticeOkControl
               ? Rect{client.x + kSaveNoticeOkRect.x,
                      client.y + kSaveNoticeOkRect.y,
                      kSaveNoticeOkRect.width, kSaveNoticeOkRect.height}
               : Rect{};
  }
  if (native_dialog_resource_ == kLoadDialog ||
      native_dialog_resource_ == kSaveDialog) {
    const auto client = native_dialog_client_rect();
    if (control_id == kSaveListControl) {
      return {client.x + kSaveListRect.x, client.y + kSaveListRect.y,
              kSaveListRect.width, kSaveListRect.height};
    }
    if (control_id == 2) {
      return {client.x + kSaveCancelRect.x, client.y + kSaveCancelRect.y,
              kSaveCancelRect.width, kSaveCancelRect.height};
    }
    return {};
  }
  if (native_dialog_resource_ != kEnvironmentDialog) return {};
  const auto client = native_dialog_client_rect();
  const auto control = environment_control_rect(control_id);
  return {client.x + control.x, client.y + control.y, control.width,
          control.height};
}

std::int32_t StartupApplication::native_dialog_control_state(
    std::int32_t control_id) const noexcept {
  if (native_dialog_resource_ == kEditorDialog) {
    if (control_id == kEditorDecreaseControl) {
      return editor_selected_row_ >= 0 &&
                     story_.class_attack_range(editor_selected_row_) > 0
                 ? 1 : 0;
    }
    if (control_id == kEditorIncreaseControl) {
      return editor_selected_row_ >= 0 &&
                     story_.class_attack_range(editor_selected_row_) < 20
                 ? 1 : 0;
    }
    return 1;
  }
  if (native_dialog_resource_ == kUnitInfoDialog) {
    if (control_id == kUnitInfoTabControl) return unit_info_page_;
    if (control_id == kUnitInfoPreviousControl) {
      return unit_info_can_previous() ? 1 : 0;
    }
    if (control_id == kUnitInfoNextControl) {
      return unit_info_can_next() ? 1 : 0;
    }
    return 0;
  }
  if (native_dialog_resource_ == kRosterOverviewDialog) {
    if (control_id == kRosterOverviewFriendlyControl) {
      return roster_overview_friendly_ ? 1 : 0;
    }
    if (control_id == kRosterOverviewEnemyControl) {
      return roster_overview_friendly_ ? 0 : 1;
    }
    return 0;
  }
  if (native_dialog_resource_ == kItemOverviewDialog) {
    return control_id == kItemOverviewTabControl ? item_overview_tab_ : 0;
  }
  if (native_dialog_resource_ != kEnvironmentDialog) return 0;
  switch (control_id) {
    case 1036: return environment_draft_.music ? 1 : 0;
    case 1037: return environment_draft_.sound ? 1 : 0;
    case 1038: return environment_draft_.auto_maximize ? 1 : 0;
    case 1005: return environment_draft_.auto_minimap ? 1 : 0;
    case 1006: return environment_draft_.keep_dialogue_open ? 1 : 0;
    case 1035: return environment_draft_.message_speed == 0 ? 1 : 0;
    case 1043: return environment_draft_.message_speed == 1 ? 1 : 0;
    case 1033: return environment_draft_.message_speed == 2 ? 1 : 0;
    case 1034: return environment_draft_.movement_speed == 0 ? 1 : 0;
    case 1044: return environment_draft_.movement_speed == 1 ? 1 : 0;
    case 1040: return environment_draft_.movement_speed == 2 ? 1 : 0;
    case kEnvironmentComboControl: return environment_draft_.dialogue_pattern;
    default: return 0;
  }
}

bool StartupApplication::native_dialog_control_default(
    std::int32_t control_id) const noexcept {
  switch (native_dialog_resource_) {
    case kEditorDialog:
      return control_id == kNativeDialogConfirmControl;
    case kUnitInfoDialog:
      return control_id == kNativeDialogConfirmControl;
    case kRosterOverviewDialog:
      return control_id == kNativeDialogConfirmControl;
    case kTerrainOverviewDialog:
      return control_id == kNativeDialogConfirmControl;
    case kItemOverviewDialog:
      return control_id == kNativeDialogConfirmControl;
    case kTreasureCatalogDialog:
      return control_id == kNativeDialogConfirmControl;
    case kEnvironmentDialog: return control_id == kEnvironmentConfirmControl;
    case kVersionInfoDialog: return control_id == kNativeDialogConfirmControl;
    case kSaveConfirmDialog: return control_id == kSaveConfirmYesControl;
    case kSaveNoticeDialog: return control_id == kSaveNoticeOkControl;
    default: return false;
  }
}

bool StartupApplication::native_dialog_has_close_button() const noexcept {
  if (native_item_detail_visible()) return false;
  return native_dialog_resource_ == kUnitInfoDialog ||
         native_dialog_resource_ == kEditorDialog ||
         native_dialog_resource_ == kRosterOverviewDialog ||
         native_dialog_resource_ == kTreasureCatalogDialog ||
         native_dialog_resource_ == kTerrainOverviewDialog ||
         native_dialog_resource_ == kItemOverviewDialog ||
         native_dialog_resource_ == kVersionInfoDialog ||
         native_dialog_resource_ == kEnvironmentDialog ||
         native_dialog_resource_ == kLoadDialog ||
         native_dialog_resource_ == kSaveDialog;
}

bool StartupApplication::hit_test_native_dialog_close(
    std::int32_t x, std::int32_t y) const noexcept {
  if (!native_dialog_has_close_button()) return false;
  const auto dialog = native_dialog_rect();
  const auto client = native_dialog_client_rect();
  const auto close_x = dialog.x + dialog.width - 20;
  const auto border_y = client.y - dialog.y;
  const auto close_y = dialog.y + 4 + (border_y - 14) / 2;
  return x >= close_x && x < close_x + 16 && y >= close_y &&
         y < close_y + 14;
}

const char* StartupApplication::environment_dialogue_pattern_label(
    std::int32_t index) const noexcept {
  return index >= 0 &&
                 index < static_cast<std::int32_t>(
                             std::size(kEnvironmentDialoguePatternLabels))
             ? kEnvironmentDialoguePatternLabels[index]
             : "";
}

std::int32_t StartupApplication::environment_dialogue_pattern_label_size(
    std::int32_t index) const noexcept {
  if (index < 0 ||
      index >= static_cast<std::int32_t>(std::size(kEnvironmentDialoguePatternLabels))) {
    return 0;
  }
  return index == 4 ? 2 : 6;
}

bool StartupApplication::save_story_state(std::vector<std::uint8_t>* data,
                                          std::string* error) const {
  return story_.save_state(data, error);
}

bool StartupApplication::load_story_state(const std::uint8_t* data,
                                          std::size_t size,
                                          std::string* error) {
  // StoryRuntime::load_state commits only after the complete state has been
  // validated, so an additional full runtime copy here only multiplies the
  // bounded WebAssembly heap peak.
  if (!story_.load_state(data, size, error)) return false;
  stage_ = Stage::opening_scene;
  menu_visible_ = false;
  hovered_menu_ = -1;
  pressed_menu_ = -1;
  top_menu_enabled_ = true;
  // The story snapshot does not own the application's R/S queue. Keep a
  // completion that was already handed to the host; otherwise re-establish the
  // queue from the loaded runtime on the next update.
  const bool has_pending_story = queued_story_selector_ >= 0;
  story_completion_handled_ = has_pending_story || story_.complete();
  if (!has_pending_story) {
    queued_story_selector_ = -1;
    queued_story_asset_.clear();
  }
  close_top_menu();
  pending_save_action_ = 0;
  pending_save_slot_ = -1;
  close_native_dialog();
  return true;
}

void StartupApplication::complete_save(bool success) noexcept {
  if (pending_save_action_ != 101) {
    close_native_dialog();
    return;
  }
  if (success) {
    native_dialog_resource_ = kSaveNoticeDialog;
    native_dialog_hovered_control_ = -1;
    native_dialog_pressed_control_ = -1;
  } else {
    native_dialog_resource_ = kSaveDialog;
    native_dialog_hovered_control_ = -1;
    native_dialog_pressed_control_ = -1;
  }
}

const char* StartupApplication::window_title() const noexcept {
  return "\u4e09\u56fd\u5fd7\u66f9\u64cd\u4f20";
}

const char* StartupApplication::presentation_asset() const noexcept {
  switch (stage_) {
    case Stage::third_wave_still:
      return kThirdWaveAsset;
    case Stage::application_menu:
      return kApplicationClientAsset;
    default:
      return nullptr;
  }
}

const char* StartupApplication::menu_asset() const noexcept {
  return focused_ ? kApplicationMenuActiveAsset : kApplicationMenuInactiveAsset;
}

const char* StartupApplication::active_video_asset() const noexcept {
  if (stage_ == Stage::press_video) {
    return kPressVideoAsset;
  }
  if (stage_ == Stage::logo_video) {
    return kLogoVideoAsset;
  }
  if (story_.ui_media_active()) {
    switch (story_.ui_media_mode()) {
      case 0:
        return kLogoVideoAsset;
      case 1:
        return kOpenVideoAsset;
      case 2:
        return kEndVideoAsset;
      case 3:
        return kPressVideoAsset;
      default:
        return nullptr;
    }
  }
  return nullptr;
}

Rect StartupApplication::active_video_rect() const noexcept {
  if (stage_ == Stage::press_video) {
    return {64, 28, 512, 384};
  }
  if (stage_ == Stage::logo_video) {
    return {160, 100, 320, 240};
  }
  if (story_.ui_media_active() && story_.ui_media_mode() >= 0 &&
      story_.ui_media_mode() < 4) {
    // 0x41F2DA centers the decoded AVI window from its MCI status geometry.
    // Mode three selects the 512x384 PRESS.AVI; the other story modes select
    // the 320x240 LOGO/OPEN/END videos.
    if (story_.ui_media_mode() == 3) {
      return {64, 28, 512, 384};
    }
    return {160, 100, 320, 240};
  }
  return {};
}

}  // namespace caocao::game
