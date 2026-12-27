import {
  memo, useEffect, useMemo,
} from '../../../lib/teact/teact';
import { getActions, withGlobal } from '../../../global';

import type { GlobalState } from '../../../global/types';
import { LeftColumnContent, SettingsScreens } from '../../../types';

import {
  selectCanSetPasscode,
  selectCurrentMessageList,
  selectIsChatOpenedFromNewsFeed,
  selectIsCurrentUserPremium,
  selectIsForumPanelOpen,
  selectIsNewsFeedAvailable,
  selectTabState,
} from '../../../global/selectors';
import { selectSharedSettings } from '../../../global/selectors/sharedState';
import { IS_TAURI } from '../../../util/browser/globalEnvironment';
import { IS_MAC_OS } from '../../../util/browser/windowEnvironment';
import buildClassName from '../../../util/buildClassName';
import captureEscKeyListener from '../../../util/captureEscKeyListener';

import useAppLayout from '../../../hooks/useAppLayout';
import useConnectionStatus from '../../../hooks/useConnectionStatus';
import useKeyboardShortcutHint from '../../../hooks/useKeyboardShortcutHint';
import useKeyboardShortcuts from '../../../hooks/useKeyboardShortcuts';
import useLang from '../../../hooks/useLang';
import useLastCallback from '../../../hooks/useLastCallback';

import Icon from '../../common/icons/Icon';
import MainMenuDropdown from '../../common/MainMenuDropdown';
import Button from '../../ui/Button';
import SearchInput from '../../ui/SearchInput';
import ShowTransition from '../../ui/ShowTransition';
import ConnectionStatusOverlay from '../ConnectionStatusOverlay';
import NewsToggleIcon from './NewsToggleIcon';
import StatusButton from './StatusButton';

import './LeftMainHeader.scss';

type OwnProps = {
  shouldHideSearch?: boolean;
  content: LeftColumnContent;
  contactsFilter: string;
  shouldSkipTransition?: boolean;
  isFoldersSidebarShown?: boolean;
  onContactsFilterChange: (query: string) => void;
  onReset: NoneToVoidFunction;
};

type StateProps = {
  isMessageListOpen: boolean;
  isCurrentUserPremium?: boolean;
  isConnectionStatusMinimized?: boolean;
  areChatsLoaded?: boolean;
  hasPasscode?: boolean;
  canSetPasscode?: boolean;
  isForumPanelOpen?: boolean;
  isNewsFeedAvailable?: boolean;
  isNewsFeedOpen?: boolean;
  isNewsFeedHighlighted?: boolean;
} & Pick<GlobalState, 'connectionState' | 'isSyncing' | 'isFetchingDifference'>;

const IS_WITH_WINDOW_BUTTONS = IS_TAURI && IS_MAC_OS;

const LeftMainHeader = ({
  shouldHideSearch,
  content,
  contactsFilter,
  isCurrentUserPremium,
  shouldSkipTransition,
  connectionState,
  isSyncing,
  isFetchingDifference,
  isMessageListOpen,
  isConnectionStatusMinimized,
  areChatsLoaded,
  hasPasscode,
  canSetPasscode,
  isFoldersSidebarShown,
  isForumPanelOpen,
  isNewsFeedAvailable,
  isNewsFeedOpen,
  isNewsFeedHighlighted,
  onContactsFilterChange,
  onReset,
}: OwnProps & StateProps) => {
  const {
    setSharedSettingOption,
    lockScreen,
    openSettingsScreen,
    closeForumPanel,
    openNewsFeed,
    closeNewsFeed,
  } = getActions();

  const lang = useLang();
  const { isMobile } = useAppLayout();

  const areContactsVisible = content === LeftColumnContent.Contacts;
  const hasMenu = content === LeftColumnContent.ChatList;

  const isSearchButton = isForumPanelOpen && isFoldersSidebarShown && !IS_WITH_WINDOW_BUTTONS;

  const { connectionStatus, connectionStatusText, connectionStatusPosition } = useConnectionStatus(
    lang,
    connectionState,
    isSyncing || isFetchingDifference,
    isMessageListOpen,
    isConnectionStatusMinimized,
    !areChatsLoaded,
  );

  const handleLockScreenHotkey = useLastCallback((e: KeyboardEvent) => {
    e.stopPropagation();
    if (hasPasscode) {
      lockScreen();
    } else {
      openSettingsScreen({ screen: SettingsScreens.PasscodeDisabled });
    }
  });

  const handleForumSearchClick = useLastCallback(() => {
    closeForumPanel();
  });

  useKeyboardShortcuts(useMemo(() => (canSetPasscode ? {
    lockScreen: handleLockScreenHotkey,
  } : undefined), [canSetPasscode]));

  const isNewsFeedShown = isNewsFeedOpen && !isMessageListOpen;

  const handleNewsToggle = useLastCallback(() => {
    if (isNewsFeedShown) {
      closeNewsFeed();
    } else {
      openNewsFeed();
    }
  });

  const lockScreenLabel = useKeyboardShortcutHint(lang('ShortcutsControllerOthersLockByPasscode'), 'lockScreen');
  const newsLabel = useKeyboardShortcutHint(lang('NewsTitle'), 'openNews');

  const MainButton = useMemo(() => {
    return ({ onTrigger, isOpen }: { onTrigger: () => void; isOpen?: boolean }) => (
      <Button
        round
        ripple={hasMenu && !isMobile}
        size="smaller"
        color="translucent"
        className={buildClassName(isOpen && 'active')}
        testId="main-menu-button"

        onClick={isSearchButton ? handleForumSearchClick : hasMenu ? onTrigger : () => onReset()}
        ariaLabel={hasMenu ? lang('AriaLabelOpenMenu') : lang('AriaLabelBackChatList')}
      >
        {isSearchButton ? (
          <Icon name="arrow-left" />
        ) : (
          <div className={buildClassName(
            'animated-menu-icon',
            !hasMenu && 'state-back',
            shouldSkipTransition && 'no-animation',
          )}
          />
        )}
      </Button>
    );
  }, [hasMenu, isSearchButton, isMobile, lang, onReset, shouldSkipTransition]);

  const toggleConnectionStatus = useLastCallback(() => {
    setSharedSettingOption({ isConnectionStatusMinimized: !isConnectionStatusMinimized });
  });

  const handleLockScreen = useLastCallback(() => {
    lockScreen();
  });

  const isSearchFocused = areContactsVisible && !(isMobile && isMessageListOpen);

  useEffect(() => (isSearchFocused ? captureEscKeyListener(() => onReset()) : undefined), [isSearchFocused, onReset]);

  return (
    <div className="LeftMainHeader">
      <div
        id="LeftMainHeader"
        className={buildClassName(
          'left-header', areContactsVisible && 'search-active', shouldSkipTransition && 'no-animation',
        )}
        data-tauri-drag-region={IS_WITH_WINDOW_BUTTONS ? true : undefined}
      >
        {lang.isRtl && <div className="DropdownMenuFiller" />}
        <MainMenuDropdown
          trigger={MainButton}
          className={buildClassName(
            hasMenu && isFoldersSidebarShown && !IS_WITH_WINDOW_BUTTONS && !isSearchButton && 'hide-menu-button',
            isSearchButton && 'forum-search-button',
          )}
        />
        {areContactsVisible ? (
          <SearchInput
            inputId="telegram-search-input"
            className={buildClassName(shouldHideSearch && 'SearchInput--hidden')}
            value={contactsFilter}
            focused={isSearchFocused}
            placeholder={lang('SearchFriends')}
            autoComplete="off"
            onChange={onContactsFilterChange}
            onReset={onReset}
          />
        ) : (
          <h3 className={buildClassName('header-title', shouldHideSearch && 'header-title-hidden')}>
            {connectionStatusPosition === 'minimized' ? connectionStatusText : 'Dialog'}
          </h3>
        )}
        {isNewsFeedAvailable && (
          <div className="search-yielding-button news-toggle-wrapper" inert={areContactsVisible}>
            <Button
              round
              ripple={!isMobile}
              size="smaller"
              color="translucent"
              noFastClick
              className="news-toggle"
              ariaLabel={newsLabel}
              onClick={handleNewsToggle}
            >
              <NewsToggleIcon isActive={Boolean(isNewsFeedHighlighted)} />
            </Button>
          </div>
        )}
        {isCurrentUserPremium && (
          <div className="search-yielding-button" inert={areContactsVisible}>
            <StatusButton />
          </div>
        )}
        {hasPasscode && (
          <Button
            round
            ripple={!isMobile}
            size="smaller"
            color="translucent"
            ariaLabel={lockScreenLabel}
            onClick={handleLockScreen}
            className={buildClassName('lock-button', !isCurrentUserPremium && 'extra-spacing')}
            iconName="unlock"
          />
        )}
        <ShowTransition
          isOpen={connectionStatusPosition === 'overlay'}
          isCustom
          className="connection-state-wrapper"
        >
          <ConnectionStatusOverlay
            connectionStatus={connectionStatus}
            connectionStatusText={connectionStatusText!}
            onClick={toggleConnectionStatus}
          />
        </ShowTransition>
      </div>
    </div>
  );
};

export default memo(withGlobal<OwnProps>(
  (global): Complete<StateProps> => {
    const tabState = selectTabState(global);
    const { messageLists } = tabState;
    const {
      connectionState, isSyncing, isFetchingDifference,
    } = global;
    const { isConnectionStatusMinimized } = selectSharedSettings(global);
    const isForumPanelOpen = selectIsForumPanelOpen(global);

    return {
      connectionState,
      isSyncing,
      isFetchingDifference,
      isMessageListOpen: Boolean(selectCurrentMessageList(global)),
      isConnectionStatusMinimized,
      isCurrentUserPremium: selectIsCurrentUserPremium(global),
      areChatsLoaded: Boolean(global.chats.listIds.active),
      hasPasscode: Boolean(global.passcode.hasPasscode),
      canSetPasscode: selectCanSetPasscode(global),
      isForumPanelOpen,
      isNewsFeedAvailable: selectIsNewsFeedAvailable(global),
      isNewsFeedOpen: tabState.newsFeed.isOpen,
      isNewsFeedHighlighted: tabState.newsFeed.isOpen
        && (!messageLists.length || selectIsChatOpenedFromNewsFeed(global, messageLists[0].chatId)),
    };
  },
)(LeftMainHeader));
