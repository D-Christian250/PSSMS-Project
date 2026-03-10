const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 5000;
const JWT_SECRET = 'your-secret-key-change-this'; // Change this in production

app.use(cors());
app.use(express.json());

mongoose.connect('mongodb://localhost:27017/PSSMS')
.then(() => {
    console.log('Database Connected !!');
}).catch((error) => {
    console.log('Error to Connect Database ::', error);
});

// User Schema for Authentication
const UserSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["admin", "staff"], default: "staff" },
    createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model("User", UserSchema);

// Parking Slot Schema
const ParkingSlotSchema = new mongoose.Schema({
    slotNumber: { type: Number, required: true, unique: true },
    slotStatus: { type: String, enum: ["Available", "Occupied"], default: "Available" }
});

const ParkingSlot = mongoose.model("ParkingSlot", ParkingSlotSchema);

// Car Schema
const CarSchema = new mongoose.Schema({
    plateNumber: { type: String, required: true },
    driverName: { type: String, required: true },
    phoneNumber: { type: String }
});

const Car = mongoose.model("Car", CarSchema);

// Parking Record Schema
const ParkingRecordSchema = new mongoose.Schema({
    car: { type: mongoose.Schema.Types.ObjectId, ref: "Car" },
    slot: { type: mongoose.Schema.Types.ObjectId, ref: "ParkingSlot" },
    entryTime: { type: Date, default: Date.now },
    exitTime: { type: Date },
    duration: { type: Number },
    totalAmount: { type: Number, default: 0 }
});

const ParkingRecord = mongoose.model("ParkingRecord", ParkingRecordSchema);

// Payment Schema
const PaymentSchema = new mongoose.Schema({
    record: { type: mongoose.Schema.Types.ObjectId, ref: "ParkingRecord" },
    amountPaid: { type: Number, required: true },
    paymentMethod: { type: String, enum: ["Cash", "Card", "Online"], default: "Cash" },
    paymentDate: { type: Date, default: Date.now }
});

const Payment = mongoose.model("Payment", PaymentSchema);

// Middleware to verify token
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ message: "Authentication required" });
    }
    
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ message: "Invalid or expired token" });
        }
        req.user = user;
        next();
    });
};

// Auth Routes
app.post("/api/register", async (req, res) => {
    try {
        const { username, email, password, role } = req.body;
        
        // Check if user exists
        const existingUser = await User.findOne({ $or: [{ email }, { username }] });
        if (existingUser) {
            return res.status(400).json({ message: "User already exists" });
        }
        
        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Create user
        const user = new User({
            username,
            email,
            password: hashedPassword,
            role: role || "staff"
        });
        
        const savedUser = await user.save();
        
        // Create token
        const token = jwt.sign(
            { id: savedUser._id, username: savedUser.username, role: savedUser.role },
            JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        res.json({
            token,
            user: {
                id: savedUser._id,
                username: savedUser.username,
                email: savedUser.email,
                role: savedUser.role
            }
        });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        
        // Find user
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ message: "Invalid credentials" });
        }
        
        // Check password
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ message: "Invalid credentials" });
        }
        
        // Create token
        const token = jwt.sign(
            { id: user._id, username: user.username, role: user.role },
            JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        res.json({
            token,
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                role: user.role
            }
        });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

// Protected Routes - Apply authentication middleware
app.get("/api/verify", authenticateToken, (req, res) => {
    res.json({ valid: true, user: req.user });
});

// Parking Slots Routes (Protected)
app.post("/api/slots", authenticateToken, async (req, res) => {
    try {
        const slot = new ParkingSlot(req.body);
        const saved = await slot.save();
        res.json(saved);
    } catch (err) {
        res.status(500).json(err);
    }
});

app.get("/api/slots", authenticateToken, async (req, res) => {
    const slots = await ParkingSlot.find();
    res.json(slots);
});

app.get("/api/slots/:id", authenticateToken, async (req, res) => {
    const slot = await ParkingSlot.findById(req.params.id);
    res.json(slot);
});

app.put("/api/slots/:id", authenticateToken, async (req, res) => {
    const updated = await ParkingSlot.findByIdAndUpdate(
        req.params.id,
        req.body,
        { new: true }
    );
    res.json(updated);
});

app.delete("/api/slots/:id", authenticateToken, async (req, res) => {
    await ParkingSlot.findByIdAndDelete(req.params.id);
    res.json({ message: "Slot Deleted" });
});

// Cars Routes (Protected)
app.post("/api/cars", authenticateToken, async (req, res) => {
    const car = new Car(req.body);
    const saved = await car.save();
    res.json(saved);
});

app.get("/api/cars", authenticateToken, async (req, res) => {
    const cars = await Car.find();
    res.json(cars);
});

app.get("/api/cars/:id", authenticateToken, async (req, res) => {
    const car = await Car.findById(req.params.id);
    res.json(car);
});

app.put("/api/cars/:id", authenticateToken, async (req, res) => {
    const updated = await Car.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updated);
});

app.delete("/api/cars/:id", authenticateToken, async (req, res) => {
    await Car.findByIdAndDelete(req.params.id);
    res.json({ message: "Car Deleted" });
});

// Records Routes (Protected)
// app.post("/api/records", authenticateToken, async (req, res) => {
//     const record = new ParkingRecord(req.body);
//     const saved = await record.save();
    
//     // Update slot status
//     if (saved.slot) {
//         await ParkingSlot.findByIdAndUpdate(saved.slot, { slotStatus: "Occupied" });
//     }
    
//     res.json(saved);
// });



// Create new parking record
app.post("/api/records", authenticateToken, async (req, res) => {
  try {
    const { car, slot } = req.body;
    
    // Check if slot is available
    const selectedSlot = await ParkingSlot.findById(slot);
    if (!selectedSlot || selectedSlot.slotStatus === "Occupied") {
      return res.status(400).json({ message: "Slot is not available" });
    }
    
    // Create new record
    const record = new ParkingRecord({
      car,
      slot,
      entryTime: new Date()
    });
    
    const saved = await record.save();
    
    // Update slot status to Occupied
    await ParkingSlot.findByIdAndUpdate(slot, { slotStatus: "Occupied" });
    
    // Populate the response
    const populatedRecord = await ParkingRecord.findById(saved._id)
      .populate("car")
      .populate("slot");
    
    res.json(populatedRecord);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

app.get("/api/records", authenticateToken, async (req, res) => {
    const records = await ParkingRecord.find()
        .populate("car")
        .populate("slot")
        .sort({ entryTime: -1 });

    res.json(records);
});

app.put("/api/records/:id/exit", authenticateToken, async (req, res) => {
    try {
        const record = await ParkingRecord.findById(req.params.id);
        if (!record) {
            return res.status(404).json({ message: "Record not found" });
        }
        
        const exitTime = new Date();
        const entryTime = new Date(record.entryTime);
        const duration = Math.ceil((exitTime - entryTime) / (1000 * 60 * 60)); // hours
        
        // Calculate amount (example: $5 per hour)
        const hourlyRate = 5;
        const totalAmount = duration * hourlyRate;
        
        record.exitTime = exitTime;
        record.duration = duration;
        record.totalAmount = totalAmount;
        
        const updated = await record.save();
        
        // Update slot status back to available
        if (record.slot) {
            await ParkingSlot.findByIdAndUpdate(record.slot, { slotStatus: "Available" });
        }
        
        res.json(updated);
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

app.get("/api/records/active", authenticateToken, async (req, res) => {
    const records = await ParkingRecord.find({ exitTime: null })
        .populate("car")
        .populate("slot");
    res.json(records);
});

app.delete("/api/records/:id", authenticateToken, async (req, res) => {
    await ParkingRecord.findByIdAndDelete(req.params.id);
    res.json({ message: "Record Deleted" });
});

// Payments Routes (Protected)
app.post("/api/payments", authenticateToken, async (req, res) => {
    const payment = new Payment(req.body);
    const saved = await payment.save();
    res.json(saved);
});

app.get("/api/payments", authenticateToken, async (req, res) => {
    const payments = await Payment.find()
        .populate({
            path: "record",
            populate: { path: "car" }
        })
        .sort({ paymentDate: -1 });
    res.json(payments);
});

// Reports Routes
app.get("/api/reports/daily", authenticateToken, async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        const payments = await Payment.find({
            paymentDate: { $gte: today, $lt: tomorrow }
        }).populate({
            path: "record",
            populate: { path: "car" }
        });
        
        const totalRevenue = payments.reduce((sum, p) => sum + p.amountPaid, 0);
        
        res.json({
            date: today,
            totalRevenue,
            totalTransactions: payments.length,
            payments
        });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

app.get("/api/reports/monthly", authenticateToken, async (req, res) => {
    try {
        const { year, month } = req.query;
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0, 23, 59, 59);
        
        const payments = await Payment.find({
            paymentDate: { $gte: startDate, $lte: endDate }
        }).populate({
            path: "record",
            populate: { path: "car" }
        });
        
        const totalRevenue = payments.reduce((sum, p) => sum + p.amountPaid, 0);
        
        // Group by payment method
        const byMethod = payments.reduce((acc, p) => {
            acc[p.paymentMethod] = (acc[p.paymentMethod] || 0) + p.amountPaid;
            return acc;
        }, {});
        
        res.json({
            month: `${year}-${month}`,
            totalRevenue,
            totalTransactions: payments.length,
            byMethod,
            payments
        });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

app.get("/api/reports/occupancy", authenticateToken, async (req, res) => {
    try {
        const totalSlots = await ParkingSlot.countDocuments();
        const occupiedSlots = await ParkingSlot.countDocuments({ slotStatus: "Occupied" });
        const availableSlots = totalSlots - occupiedSlots;
        
        const activeRecords = await ParkingRecord.find({ exitTime: null })
            .populate("car")
            .populate("slot");
        
        res.json({
            totalSlots,
            occupiedSlots,
            availableSlots,
            occupancyRate: totalSlots > 0 ? (occupiedSlots / totalSlots * 100).toFixed(2) : 0,
            activeRecords
        });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

app.get("/", (req, res) => {
    res.send("Parking Management API Running");
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});