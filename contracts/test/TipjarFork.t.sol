// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {Test} from "forge-std/Test.sol";
import {TipFeeVault} from "../src/TipFeeVault.sol";
import {Tipjar} from "../src/Tipjar.sol";

/// Tips real Montra coins on a fork of Elysium. Skipped unless ELYSIUM_RPC_URL is set.
///   ELYSIUM_RPC_URL=https://rpc.elysium.kinetiq.xyz forge test --match-contract TipjarFork -vv
contract TipjarForkTest is Test {
    address constant BDG = 0xC43838F550B75d3ECB14Fc8210F901CA9A44A36E;
    address constant BDG_CREATOR = 0x522158c20Afe9019A12F9e564dca1650E554aeaD;
    address constant ROOM = 0x431387f7f22370553B15cC561cD325CFd0b70ac1;
    address constant ROOM_CREATOR = 0xB08Abe37b9Dd68cc6916061f05b8e75C4c5B5f31;

    function setUp() public {
        string memory url = vm.envOr("ELYSIUM_RPC_URL", string(""));
        if (bytes(url).length == 0) vm.skip(true);
        vm.createSelectFork(url);
    }

    function test_tipsRealMontraCoins() public {
        TipFeeVault vault = new TipFeeVault(address(this), address(this));
        Tipjar jar = new Tipjar(address(this), payable(address(vault)), 200, 0.001 ether);
        assertEq(jar.creatorOf(BDG), BDG_CREATOR);
        assertEq(jar.creatorOf(ROOM), ROOM_CREATOR);
        address fan = makeAddr("fan");
        vm.deal(fan, 2 ether);
        uint256 before = ROOM_CREATOR.balance;
        vm.prank(fan);
        jar.tipCoin{value: 1 ether}(ROOM, "gm");
        assertEq(ROOM_CREATOR.balance - before, 0.98 ether);
    }
}
