const mongoose = require("mongoose");
const Schema = mongoose.Schema;

// this will be our data base's data structure
const CustomersSchema = new Schema(
  {
    accountid: String,
    consumerkey: String,
    consumersecret: String,
    tokenid: String,
    tokensecret: String,
    name: String,
    restleturl: String,
  },
  { collection: "Customer" }
);


// export the new Schema so we could modify it using Node.js
var Customers = mongoose.model("Customer", CustomersSchema);

module.exports = {
  Customers: Customers,
};