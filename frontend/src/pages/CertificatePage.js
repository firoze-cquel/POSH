import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { 
  Award, 
  Download, 
  Printer,
  ArrowLeft,
  Shield,
  CheckCircle2
} from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const CertificatePage = () => {
  const { resultId } = useParams();
  const { getAuthHeader } = useAuth();
  const navigate = useNavigate();
  const [certificate, setCertificate] = useState(null);
  const [loading, setLoading] = useState(true);
  const certificateRef = useRef(null);

  useEffect(() => {
    fetchCertificate();
  }, [resultId]);

  const fetchCertificate = async () => {
    try {
      const response = await axios.get(`${API}/user/certificate/${resultId}`, {
        headers: getAuthHeader()
      });
      setCertificate(response.data);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to load certificate');
      navigate('/results');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
      </div>
    );
  }

  if (!certificate) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <div className="text-center">
          <p className="text-slate-500 mb-4">Certificate not found</p>
          <Link to="/results">
            <Button>Back to Results</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4" data-testid="certificate-page">
      {/* Actions - Hidden on print */}
      <div className="max-w-4xl mx-auto mb-6 flex items-center justify-between no-print">
        <Link to="/results">
          <Button variant="ghost" className="text-slate-600" data-testid="back-to-results-btn">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Results
          </Button>
        </Link>
        <Button
          onClick={handlePrint}
          className="bg-slate-900 hover:bg-slate-800 text-white rounded-full"
          data-testid="print-certificate-btn"
        >
          <Printer className="w-4 h-4 mr-2" />
          Print Certificate
        </Button>
      </div>

      {/* Certificate */}
      <div 
        ref={certificateRef}
        className="max-w-4xl mx-auto bg-white shadow-2xl"
        style={{ aspectRatio: '1.414/1' }}
      >
        <div className="certificate h-full p-12 relative">
          {/* Decorative corners */}
          <div className="absolute top-6 left-6 w-24 h-24 border-l-4 border-t-4 border-emerald-500"></div>
          <div className="absolute top-6 right-6 w-24 h-24 border-r-4 border-t-4 border-emerald-500"></div>
          <div className="absolute bottom-6 left-6 w-24 h-24 border-l-4 border-b-4 border-emerald-500"></div>
          <div className="absolute bottom-6 right-6 w-24 h-24 border-r-4 border-b-4 border-emerald-500"></div>

          {/* Content */}
          <div className="h-full flex flex-col items-center justify-between text-center relative z-10 py-8">
            {/* Header */}
            <div>
              <div className="flex items-center justify-center gap-3 mb-4">
                <div className="w-16 h-16 bg-slate-900 rounded-xl flex items-center justify-center">
                  <Shield className="w-8 h-8 text-white" />
                </div>
              </div>
              <h1 className="text-4xl font-bold text-slate-900 font-['Outfit'] tracking-tight">
                CERTIFICATE OF COMPLETION
              </h1>
              <div className="w-32 h-1 bg-emerald-500 mx-auto mt-4"></div>
            </div>

            {/* Main Content */}
            <div className="space-y-6">
              <p className="text-lg text-slate-500">This is to certify that</p>
              <h2 className="text-5xl font-bold text-slate-900 font-['Outfit']">
                {certificate.user_name}
              </h2>
              <p className="text-lg text-slate-500">has successfully completed</p>
              <h3 className="text-3xl font-semibold text-slate-800 font-['Outfit']">
                {certificate.quiz_title}
              </h3>
              <div className="flex items-center justify-center gap-2 text-emerald-600">
                <CheckCircle2 className="w-6 h-6" />
                <span className="text-xl font-medium">Score: {certificate.score}%</span>
              </div>
            </div>

            {/* Footer */}
            <div className="space-y-4">
              <p className="text-slate-500">
                Date of Completion: <span className="font-semibold text-slate-700">{formatDate(certificate.date)}</span>
              </p>
              <div className="flex items-center justify-center gap-2">
                <Award className="w-6 h-6 text-amber-500" />
                <p className="text-sm text-slate-400">
                  Certificate ID: {certificate.certificate_id}
                </p>
              </div>
              <div className="pt-4">
                <p className="text-xs text-slate-400">
                  POSH Compliance Training Portal
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CertificatePage;
