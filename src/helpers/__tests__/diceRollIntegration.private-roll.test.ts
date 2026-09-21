import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  sendMessageMock: vi.fn<(channel: string, payload?: unknown, options?: unknown) => Promise<void>>(),
  playerGetIdMock: vi.fn<() => Promise<string>>(),
  playerGetNameMock: vi.fn<() => Promise<string>>(),
  broadcastOnMessageMock: vi.fn<(channel: string, callback: (event: { data?: unknown }) => void) => () => void>(),
}));

vi.mock('@owlbear-rodeo/sdk', () => ({
  default: {
    broadcast: {
      sendMessage: mocks.sendMessageMock,
      onMessage: mocks.broadcastOnMessageMock,
    },
    player: {
      getId: mocks.playerGetIdMock,
      getName: mocks.playerGetNameMock,
    },
  },
}));

vi.mock('../Logger', () => ({
  default: {
    log: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

import { sendCentralDiceRoll } from '../DiceRollIntegration';
import { SettingsConstants } from '../../interfaces/MetadataKeys';

describe('private roll visibility routing', () => {
  beforeEach(() => {
    mocks.sendMessageMock.mockReset();
    mocks.playerGetIdMock.mockClear();
    mocks.playerGetNameMock.mockClear();
    mocks.broadcastOnMessageMock.mockClear();

    mocks.sendMessageMock.mockImplementation((channel: string, payload?: unknown) => {
      if (channel === 'dice-plus/isReady' && payload && typeof payload === 'object' && 'requestId' in payload) {
        const readyHandler = mocks.broadcastOnMessageMock.mock.calls.find(
          ([message]) => message === 'dice-plus/isReady'
        )?.[1] as ((event: { data?: unknown }) => void) | undefined;
        if (typeof readyHandler === 'function') {
          readyHandler({ data: { requestId: payload.requestId, ready: true, timestamp: Date.now() } });
        }
      }
      return Promise.resolve();
    });

    mocks.broadcastOnMessageMock.mockImplementation((_channel: string, _callback: (event: { data?: unknown }) => void) => {
      return () => undefined;
    });
  });

  it('routes the text-based roll to local-only when visibility is SELF', async () => {
    await sendCentralDiceRoll({
      notation: '1d20',
      actionName: 'Attack',
      senderName: 'Test',
      senderId: 'sender-1',
      senderColor: '#fff',
      rollVisibility: 'SELF',
    }, {
      [SettingsConstants.ENABLE_TEXT_BASED_ROLLS]: true,
    });

    expect(mocks.sendMessageMock).toHaveBeenCalledWith(
      expect.stringContaining('text-roll-result'),
      expect.objectContaining({ actionName: 'Attack', senderName: 'Test' }),
      { destination: 'LOCAL' }
    );
  });

  it('routes Dice+ to GM-only when visibility is SELF', async () => {
    await sendCentralDiceRoll({
      notation: '1d20',
      actionName: 'Attack',
      senderName: 'Test',
      senderId: 'sender-1',
      senderColor: '#fff',
      rollVisibility: 'SELF',
    }, {
      [SettingsConstants.ENABLE_DICE_PLUS]: true,
    });

    const rollRequestCall = mocks.sendMessageMock.mock.calls.find(
      ([channel]) => channel === 'dice-plus/roll-request'
    );

    expect(rollRequestCall).toBeTruthy();
    expect(rollRequestCall?.[1]).toEqual(expect.objectContaining({ rollTarget: 'gm_only' }));
    expect(rollRequestCall?.[2]).toEqual({ destination: 'ALL' });
  });
});
