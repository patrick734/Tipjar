// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {Script, console2} from "forge-std/Script.sol";
import {TipFeeVault} from "../src/TipFeeVault.sol";
import {Tipjar} from "../src/Tipjar.sol";

/**
 * Deploys Tipjar on Elysium mainnet: the fee vault and the tip jar. The cut defaults to 2% of each tip and the minimum
 * tip to 0.001 HYPE.
 *
 *   forge script script/Deploy.s.sol --rpc-url <elysium rpc> --broadcast --account <keystore>
 */
contract Deploy is Script {
    function run() external returns (TipFeeVault vault, Tipjar jar) {
        if (block.chainid != 99901 && !vm.envOr("ALLOW_OTHER_CHAIN", false)) {
            revert("Not Elysium mainnet (chain 99901)");
        }
        vm.startBroadcast();
        address owner = vm.envOr("OWNER", msg.sender);
        address treasury = vm.envOr("TREASURY", owner);
        vault = new TipFeeVault(owner, treasury);
        jar = new Tipjar(
            owner,
            payable(address(vault)),
            uint16(vm.envOr("CUT_BPS", uint256(200))),
            vm.envOr("MIN_TIP", uint256(0.001 ether))
        );
        vm.stopBroadcast();
        console2.log("TipFeeVault:", address(vault));
        console2.log("Tipjar:     ", address(jar));
        console2.log("Owner:", owner, "Treasury:", treasury);
        console2.log("Deployed at block (approx):", block.number);
    }
}
