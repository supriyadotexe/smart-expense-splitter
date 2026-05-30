const groupModel = require("../models/group.model");
const userModel = require("../models/user.model");

exports.createGroup = async (req, res) => {
    try {
        const { groupName, members } = req.body;
        const fullMembers = members ? [...new Set([...members, req.user.id])] : [req.user.id];
        const group = await groupModel.create({
            groupName,
            members: fullMembers,
            createdBy: req.user.id,
        });
        res.status(201).json({
            message: "Group created successfully",
            group: group,
        });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};

exports.addMember = async (req, res) => {
    try {
        const group = await groupModel.findById(req.params.groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }

        if (String(group.createdBy) !== req.user.id) {
            return res.status(403).json({ message: "Only group creator can add members" });
        }

        const { memberId } = req.body;
        const user = await userModel.findById(memberId);
        if (!user) return res.status(404).json({ msg: "User not found" });

        const alreadyInGroup = group.members.some((member) => String(member) === String(memberId));
        if (alreadyInGroup) {
            return res.status(400).json({ msg: "Member already in group" });
        }

        await group.updateOne({
            $push: {
                members: memberId
            }
        });
        const updatedGroup = await groupModel.findById(group._id).populate('members', 'name email');

        res.status(201).json({
            message: "Member added to the group successfully",
            group: updatedGroup,
        });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};

exports.removeMember = async (req, res) => {
    try {
        const group = await groupModel.findById(req.params.groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }

        if (String(group.createdBy) !== req.user.id) {
            return res.status(403).json({ message: "Only group creator can remove members" });
        }

        const { memberId } = req.body;
        const user = await userModel.findById(memberId);
        if (!user) return res.status(404).json({ message: "User not found" });

        const inGroup = group.members.some((member) => String(member) === String(memberId));
        if (!inGroup) {
            return res.status(400).json({ message: "Member not in group" });
        }

        if (String(memberId) === String(group.createdBy)) {
            return res.status(400).json({ message: "Cannot remove group creator" });
        }

        await group.updateOne({
            $pull: {
                members: memberId
            }
        });
        const updatedGroup = await groupModel.findById(group._id).populate('members', 'name email');

        res.status(200).json({
            message: "Member removed from the group successfully",
            group: updatedGroup,
        });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};

exports.getGroups = async (req, res) => {
    try {
        const groups = await groupModel.find({ members: req.user.id }).populate("members", "name email");
        res.status(200).json({
            message: "Groups fetched successfully",
            groups: groups
        });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};