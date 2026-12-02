// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {Test} from "forge-std/Test.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {TipFeeVault} from "../src/TipFeeVault.sol";
import {Tipjar} from "../src/Tipjar.sol";

/// Like a Montra coin: an ERC-20 that names the wallet that launched it.
contract Coin is ERC20 {
    address public creator;

    constructor(address creator_) ERC20("Coin", "COIN") {
        creator = creator_;
        _mint(msg.sender, 1e30);
    }
}

contract PlainCoin is ERC20 {
    constructor() ERC20("Plain", "PLN") {}
}

contract Refuser {
    receive() external payable {
        revert("no");
    }
}

contract TipjarTest is Test {
    TipFeeVault vault;
    Tipjar jar;
    Coin coin;
    address owner = makeAddr("owner");
    address treasury = makeAddr("treasury");
    address dev = makeAddr("dev");
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");
    uint16 constant CUT = 200; // 2%
    uint256 constant MIN = 0.001 ether;

    function setUp() public {
        vault = new TipFeeVault(owner, treasury);
        jar = new Tipjar(owner, payable(address(vault)), CUT, MIN);
        coin = new Coin(dev);
        vm.deal(alice, 100 ether);
        vm.deal(bob, 100 ether);
    }

    function test_tipCoinPaysItsCreator() public {
        vm.prank(alice);
        uint256 id = jar.tipCoin{value: 1 ether}(address(coin), "gm devs, keep building");
        assertEq(dev.balance, 0.98 ether);
        assertEq(address(vault).balance, 0.02 ether);
        assertEq(address(jar).balance, 0);
        Tipjar.Tip memory t = jar.getTip(id);
        assertEq(t.from, alice);
        assertEq(t.coin, address(coin));
        assertEq(t.to, dev);
        assertEq(t.amount, 1 ether);
        assertEq(t.message, "gm devs, keep building");
        vm.prank(bob);
        jar.tipCoin{value: 2 ether}(address(coin), "");
        assertEq(jar.tipsForCoin(address(coin)).length, 2);
        assertEq(jar.coinTotal(address(coin)), 3 ether);
        assertEq(jar.receivedTotal(dev), 3 ether);
        assertEq(jar.tipsSent(alice)[0], id);
        assertEq(jar.tipsReceived(dev).length, 2);
    }

    function test_tipWallet() public {
        vm.prank(alice);
        uint256 id = jar.tipWallet{value: 0.5 ether}(bob, "thanks for the thread");
        assertEq(bob.balance, 100 ether + 0.49 ether);
        assertEq(jar.getTip(id).coin, address(0));
        assertEq(jar.tipsForCoin(address(0)).length, 0); // wallet tips aren't a coin's wall
        uint256[] memory ids = new uint256[](1);
        ids[0] = id;
        assertEq(jar.getTips(ids)[0].to, bob);
    }

    function test_coinWithoutCreatorIsRefused() public {
        PlainCoin plain = new PlainCoin();
        assertEq(jar.creatorOf(address(plain)), address(0));
        assertEq(jar.creatorOf(alice), address(0)); // not a contract
        vm.prank(alice);
        vm.expectRevert(Tipjar.NoCreator.selector);
        jar.tipCoin{value: 1 ether}(address(plain), "");
        vm.prank(alice);
        vm.expectRevert(Tipjar.NoCreator.selector);
        jar.tipCoin{value: 1 ether}(bob, "");
    }

    function test_rules() public {
        vm.startPrank(alice);
        vm.expectRevert(abi.encodeWithSelector(Tipjar.TooSmall.selector, MIN));
        jar.tipWallet{value: MIN - 1}(bob, "");
        vm.expectRevert(abi.encodeWithSelector(Tipjar.TooSmall.selector, MIN));
        jar.tipWallet(bob, "");
        bytes memory long = new bytes(201);
        for (uint256 i; i < long.length; ++i) {
            long[i] = "a";
        }
        vm.expectRevert(Tipjar.MessageTooLong.selector);
        jar.tipWallet{value: 1 ether}(bob, string(long));
        vm.expectRevert(Tipjar.BadRecipient.selector);
        jar.tipWallet{value: 1 ether}(address(0), "");
        Refuser r = new Refuser();
        vm.expectRevert(Tipjar.TransferFailed.selector); // the whole tip is undone; nothing is kept
        jar.tipWallet{value: 1 ether}(address(r), "");
        vm.stopPrank();
        assertEq(alice.balance, 100 ether);
    }

    function test_settings() public {
        vm.prank(owner);
        vm.expectRevert(Tipjar.InvalidConfig.selector);
        jar.setSettings(501, MIN);
        vm.prank(owner);
        vm.expectRevert(Tipjar.InvalidConfig.selector);
        jar.setSettings(CUT, 0.2 ether);
        vm.prank(alice);
        vm.expectRevert();
        jar.setSettings(0, 0);
        vm.prank(owner);
        jar.setSettings(0, 0);
        vm.prank(alice);
        jar.tipWallet{value: 1 ether}(bob, "");
        assertEq(address(vault).balance, 0);
        assertEq(bob.balance, 101 ether);
    }

    /// Whatever the amount, the recipient and the vault get exactly what was sent, and the jar keeps nothing.
    function testFuzz_tipsAddUp(uint96 amount, uint16 cut) public {
        amount = uint96(bound(amount, MIN, 50 ether));
        cut = uint16(bound(cut, 0, 500));
        vm.prank(owner);
        jar.setSettings(cut, MIN);
        vm.prank(alice);
        jar.tipCoin{value: amount}(address(coin), "x");
        assertEq(dev.balance + address(vault).balance, amount);
        assertEq(address(vault).balance, (uint256(amount) * cut) / 10_000);
        assertEq(address(jar).balance, 0);
    }
}
