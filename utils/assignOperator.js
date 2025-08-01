const Operator = require("../models/Operator");
const Ticket = require("../models/Ticket");

const isOperatorCurrentlyAvailable = (operator) => {
  const now = new Date();
  const currentHour = now.getHours();
  const currentMinutes = now.getMinutes();
  const currentTimeInMinutes = currentHour * 60 + currentMinutes;

  const [startHour, startMinutes] = operator.availabilityHours.start
    .split(":")
    .map(Number);
  const [endHour, endMinutes] = operator.availabilityHours.end
    .split(":")
    .map(Number);

  const startTimeInMinutes = startHour * 60 + startMinutes;
  const endTimeInMinutes = endHour * 60 + endMinutes;

  return (
    currentTimeInMinutes >= startTimeInMinutes &&
    currentTimeInMinutes <= endTimeInMinutes
  );
};

const assignOperator = async (requestType) => {
  try {
    const eligibleOperators = await Operator.find({
      manageableRequestTypes: requestType,
    });

    availableOperators = [];

    for (const op of eligibleOperators) {
      if (isOperatorCurrentlyAvailable(op)) {
        const activeTicketsCount = await Ticket.countDocuments({
          assignedTo: op._id,
          status: { $in: ["Aperto", "In Lavorazione"] },
        });

        if (activeTicketsCount === 0) {
          availableOperators.push(op);
        }
      }
    }

    if (availableOperators.length > 0) {
      return availableOperators[0];
    } else {
      return null;
    }
  } catch (error) {
    console.error("Error assigning operator:", error.message);
    return null;
  }
};

module.exports = assignOperator;
