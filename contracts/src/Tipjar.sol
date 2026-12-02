// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @notice Montra coins expose the wallet that launched them.
interface ICreatorToken {
    function creator() external view returns (address);
}

/**
 * @title Tipjar
 * @notice Tip jars for every coin on Elysium, and for any wallet. A tip is HYPE plus a short public message.
 *
 *          - `tipCoin(coin, message)` tips the team behind a coin: the contract reads the coin's `creator()` (every
 *            Montra coin has one) and pays that wallet in the same transaction. Each coin's tips form its public
 *            wall.
 *          - `tipWallet(to, message)` tips any wallet (the site also resolves .ely names to wallets).
 *
 *         Nothing is held: each tip goes straight to its recipient, minus a cut (`cutBps`, at most `MAX_CUT_BPS`)
 *         that goes to the fee vault. Every tip is stored with its sender, recipient, amount, time and message, so
 *         walls and leaderboards can be read from the chain. The owner can change the cut within its cap and the
 *         minimum tip, nothing else.
 */
contract Tipjar is Ownable2Step, ReentrancyGuard {
    uint16 public constant MAX_CUT_BPS = 500;
    uint256 public constant MAX_MIN_TIP = 0.1 ether;
    uint256 public constant MAX_MESSAGE = 200;

    struct Tip {
        address from;
        /// @notice The coin tipped (address(0) for a tip to a wallet).
        address coin;
        /// @notice Who received it: the coin's creator, or the wallet tipped.
        address to;
        uint40 time;
        uint256 amount;
        string message;
    }

    address payable public immutable feeVault;
    uint16 public cutBps;
    uint256 public minTip;

    Tip[] private _tips;
    mapping(address coin => uint256[]) private _byCoin;
    mapping(address to => uint256[]) private _received;
    mapping(address from => uint256[]) private _sent;
    mapping(address coin => uint256) public coinTotal;
    mapping(address to => uint256) public receivedTotal;

    event Tipped(
        uint256 indexed id,
        address indexed from,
        address indexed to,
        address coin,
        uint256 amount,
        uint256 cut,
        string message
    );
    event SettingsSet(uint16 cutBps, uint256 minTip);

    error InvalidConfig();
    error TooSmall(uint256 minTip);
    error MessageTooLong();
    error NoCreator();
    error BadRecipient();
    error TransferFailed();

    constructor(address owner_, address payable feeVault_, uint16 cutBps_, uint256 minTip_) Ownable(owner_) {
        if (feeVault_ == address(0)) revert InvalidConfig();
        feeVault = feeVault_;
        _set(cutBps_, minTip_);
    }

    /// @notice Tips the creator of `coin` with the HYPE sent and a public message (up to 200 bytes).
    function tipCoin(address coin, string calldata message) external payable nonReentrant returns (uint256 id) {
        address to = creatorOf(coin);
        if (to == address(0)) revert NoCreator();
        id = _tip(coin, to, message);
        _byCoin[coin].push(id);
        coinTotal[coin] += msg.value;
    }

    /// @notice Tips `to` with the HYPE sent and a public message (up to 200 bytes).
    function tipWallet(address to, string calldata message) external payable nonReentrant returns (uint256 id) {
        if (to == address(0) || to == address(this)) revert BadRecipient();
        id = _tip(address(0), to, message);
    }

    // ------------------------------------------------------------------ views

    /// @notice The wallet that launched `coin`, or address(0) if it doesn't say.
    function creatorOf(address coin) public view returns (address) {
        if (coin.code.length == 0) return address(0);
        try ICreatorToken(coin).creator() returns (address c) {
            return c;
        } catch {
            return address(0);
        }
    }

    function tipCount() external view returns (uint256) {
        return _tips.length;
    }

    function getTip(uint256 id) external view returns (Tip memory) {
        return _tips[id];
    }

    /// @notice Tips by id, for reading a page of a wall at once.
    function getTips(uint256[] calldata ids) external view returns (Tip[] memory out) {
        out = new Tip[](ids.length);
        for (uint256 i; i < ids.length; ++i) {
            out[i] = _tips[ids[i]];
        }
    }

    function tipsForCoin(address coin) external view returns (uint256[] memory) {
        return _byCoin[coin];
    }

    function tipsReceived(address to) external view returns (uint256[] memory) {
        return _received[to];
    }

    function tipsSent(address from) external view returns (uint256[] memory) {
        return _sent[from];
    }

    function setSettings(uint16 cutBps_, uint256 minTip_) external onlyOwner {
        _set(cutBps_, minTip_);
    }

    // --------------------------------------------------------------- internal

    function _set(uint16 cutBps_, uint256 minTip_) private {
        if (cutBps_ > MAX_CUT_BPS || minTip_ > MAX_MIN_TIP) revert InvalidConfig();
        cutBps = cutBps_;
        minTip = minTip_;
        emit SettingsSet(cutBps_, minTip_);
    }

    function _tip(address coin, address to, string calldata message) private returns (uint256 id) {
        if (msg.value == 0 || msg.value < minTip) revert TooSmall(minTip);
        if (bytes(message).length > MAX_MESSAGE) revert MessageTooLong();
        uint256 cut = (msg.value * cutBps) / 10_000;
        id = _tips.length;
        _tips.push(
            Tip({
                from: msg.sender, coin: coin, to: to, time: uint40(block.timestamp), amount: msg.value, message: message
            })
        );
        _received[to].push(id);
        _sent[msg.sender].push(id);
        receivedTotal[to] += msg.value;
        emit Tipped(id, msg.sender, to, coin, msg.value, cut, message);
        if (cut != 0) _send(feeVault, cut);
        _send(to, msg.value - cut);
    }

    function _send(address to, uint256 amount) private {
        (bool ok,) = to.call{value: amount}("");
        if (!ok) revert TransferFailed();
    }
}
